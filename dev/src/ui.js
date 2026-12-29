// ===================== THÈME =====================
function themePref() { try { return localStorage.getItem("muscu_theme") || "clair"; } catch (e) { return "clair"; } }
function applyTheme() { const p = themePref(); const dark = p === "sombre" || (p === "auto" && matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.classList.toggle("dark", dark); }
const isDark = () => document.documentElement.classList.contains("dark");
applyTheme();
// ===================== ÉTAT UI =====================
const S = { tab: "today", day: todayKey(), sheet: null, add: { tab: "search", meal: null, q: "", sel: null, g: 100, items: null, busy: false, note: "", img: null, scan: null, err: "" },
  draft: {}, aiOut: {}, busy: {}, chat: [], progEx: null, histOpen: null };
let charts = [];
function toast(msg) { $$(".toast").forEach(x => x.remove()); const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
function isEditing() { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== "file"; }
let pendingRender = false;
function render() {
  if (isEditing() || S.dragging) { pendingRender = true; return; } // S.dragging : glisser ≡ de « Modifier la séance » en cours
  pendingRender = false;
  const views = { today: typeof viewTodayN === "function" ? viewTodayN : viewToday, fridge: viewKitchen, workout: viewWorkout, progress: viewProgress, coach: viewCoach, profile: viewProfile,
    explore: typeof viewExplore === "function" ? viewExplore : viewToday, amis: typeof viewAmis === "function" ? viewAmis : viewToday, // bloc 2 (accueil.js)
    progs: typeof viewProgs === "function" ? viewProgs : viewWorkout, // bloc 2, livraison B (progs.js)
    rmuscu: typeof viewRegMuscu === "function" ? viewRegMuscu : viewProfile, // bloc 2, livraison D (reglmuscu.js)
    douleurs: typeof viewDouleurs === "function" ? viewDouleurs : viewProfile, // Profil › Mes douleurs (09/12, remplacer.js)
    masalle: typeof viewMaSalle === "function" ? viewMaSalle : viewProfile, // Profil › Ma salle (11/12, sallevue.js)
    profilnut: typeof viewProfilNut === "function" ? viewProfilNut : viewProfile, // Profil › Mon profil nutrition (lot L3, 18/12, profilnut.js)
    sons: typeof viewSons === "function" ? viewSons : viewProfile, notifs: typeof viewNotifs === "function" ? viewNotifs : viewProfile, rappel: typeof viewRappel === "function" ? viewRappel : viewProfile, // Profil › Sons et vibrations, Notifications, Rappel de séance (19/12, sons.js)
    unites: typeof viewUnites === "function" ? viewUnites : viewProfile, // Profil › Unités (livres, 20/12, unites.js)
    histw: typeof viewHistW === "function" ? viewHistW : viewProgress, modif: typeof viewModif === "function" ? viewModif : viewProgress, fin: typeof viewFin === "function" ? viewFin : viewWorkout, partage: typeof viewPartage === "function" ? viewPartage : viewWorkout, // fin de séance, cartes à partager (24/12, finvue.js) ; une séance terminée : lire, modifier (23/12, modifseance.js)
    budget: viewBudget, diete: viewDiete, recette: viewFiche, recettes: viewRecettes, // Cuisine (25/12, semaine.js et fiche.js)
    recup: typeof viewRecup === "function" ? viewRecup : viewProfile }; // Profil › Mes données › Récupérer mon historique (23/12, recupvue.js)
  const sy = window.scrollY;
  $("#app").classList.toggle("wide", (S.tab === "workout" && S.wMode === "3d") || S.tab === "fridge"); $("#app").classList.toggle("full", S.tab === "workout" && S.wMode === "3d");
  $("#app").innerHTML = (views[S.tab] || viewToday)();
  $("#nav").innerHTML = navHTML();

  renderSheet();
  window.scrollTo(0, sy);
  if (S.tab === "progress") drawCharts();
  const holder = $("#scene3d");
  if (holder && S.tab === "fridge") { mount3D("fridge", holder, buildFridge); updateFridge3D(fridgeItems()); }
  else if (holder && S.tab === "workout") mount3D("gym", holder, buildGym);
  else V3.active = null;
}
function renderSheet() {
  const el = $("#sheet");
  if (!S.sheet) { el.innerHTML = ""; return; }
  el.innerHTML = `<div class="sheet-bg" data-act="closeSheetBg"><div class="sheet">${S.sheet()}</div></div>`;
  if (typeof bodyAfterSheet === "function") bodyAfterSheet();
}
function openSheet(fn) { S.sheet = fn; renderSheet(); }
function closeSheet() { S.sheet = null; S.bodyEx = null; renderSheet(); if (typeof V3 !== "undefined" && V3.active && V3.active.key === "body") { V3.active = V3.prevActive && V3.prevActive.renderer.domElement.isConnected ? V3.prevActive : null; } if (typeof V3 !== "undefined" && V3.clearSel) V3.clearSel(); }
document.addEventListener("focusout", () => setTimeout(() => { if (pendingRender && !isEditing()) render(); }, 50));

const ICONS = {
  today: '<path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  workout: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  progress: '<path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  coach: '<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>',
  fridge: '<rect x="6" y="2.5" width="12" height="19" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M6 9.5h12M9 5.5v2M9 12.5v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  profile: '<circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="2" fill="none"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'
};
function navHTML() {
  const L = { today: "Aujourd'hui", fridge: "Cuisine", workout: "Séance", progress: "Progrès", coach: "Coach", profile: "Profil" };
  const btn = k => `<button class="${S.tab === k ? "on" : ""}" data-act="tab" data-v="${k}"><svg viewBox="0 0 24 24">${ICONS[k]}</svg>${L[k]}${k === "workout" && liveWorkout() ? " •" : ""}</button>`;
  const keys = Object.keys(L);
  return keys.slice(0, 3).map(btn).join("") + `<button class="scanbtn" data-act="scanHub" aria-label="Scanner un aliment"><span><svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 9v6M10 9v6M13 9v6M17 9v6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg></span>Scanner</button>` + keys.slice(3).map(btn).join("");
}
function statusBanner() {
  if (Store.banner) return Store.banner();
  if (Store.mode === "local") return `<div class="banner">Mode aperçu : les données sont gardées seulement dans ce navigateur. Ouvre l'app depuis son lien claude.ai pour activer la synchro iPhone ↔ Mac.</div>`;
  if (Store.offline) return `<div class="banner">Connexion aux données impossible pour l'instant : ce qui s'affiche peut ne pas être à jour.</div>`;
  if (!Store.loaded) return `<div class="banner"><span class="spin"></span> Chargement de tes données…</div>`;
  return "";
}

// ===================== AUJOURD'HUI =====================
function ring(val, max, color, size = 118) {
  const r = size / 2 - 9, c = 2 * Math.PI * r, p = Math.min(1, max ? val / max : 0);
  return `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--chip)" stroke-width="10" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${val > max * 1.05 ? "var(--red)" : color}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/></svg>`;
}
function macroBar(label, v, max, color) {
  return `<div class="grow"><div class="row between xs"><span class="b">${label}</span><span class="mut">${r0(v)} / ${max} g</span></div><div class="bar"><i style="width:${Math.min(100, max ? v / max * 100 : 0)}%;background:${v > max * 1.1 ? "var(--red)" : color}"></i></div></div>`;
}
function viewToday() {
  const k = S.day, d = day(k), t = dayTotals(k), T = Object.assign(targets(), typeof dayTargets === "function" ? dayTargets(k) : {});
  const left = T.kcal - t.kcal;
  const sugarMax = r0(T.kcal * 0.1 / 4), satMax = r0(T.kcal * 0.1 / 9);
  const mini = (lab, v, ref, max) => `<span class="${max ? (v > ref ? "tag red" : "tag") : (v >= ref ? "tag grn" : "tag")}">${lab} ${r1(v)}/${ref} g</span>`;
  const entryRow = e => `<div class="entry" data-act="editEntry" data-v="${esc(e.id)}">${e.src === "plan" || e.src === "recette" ? dishImg(e.name, { size: "mini" }) : ""}<div class="grow"><div>${esc(e.name)}${e.brand ? ` <span class="mut xs">${esc(e.brand)}</span>` : ""}</div><div class="mut xs">${e.src === "estim" ? "estimation" : e.src === "rapide" ? "ajout rapide" : esc(e.g) + " g"} · P ${nq(e.n.p)} · G ${nq(e.n.c)} · L ${nq(e.n.f)}${e.meal ? " · " + esc(e.meal) : ""}${e.src === "ia" ? " · estimé" : ""}</div></div><div class="b">${nq(e.n.kcal)}</div></div>`;
  const all = (d.entries || []).slice().sort((x, y) => (y.t || 0) - (x.t || 0));
  const groups = S.byMeal ? ["", ...MEALS].map(m => [m, all.filter(e => (e.meal || "") === m)]).filter(([m, es]) => es.length) : [];
  const meals = `<div class="card"><div class="row between"><h3 style="margin:0">Ce que j'ai mangé <span class="mut sm">${r0(t.kcal)} kcal</span></h3><div class="row" style="gap:6px"><button class="small sec" data-act="copyYesterday" title="Copier tout ce que j'ai mangé hier">↺ Copier hier</button><button class="small" data-act="openAdd" data-v="">+ Ajouter</button></div></div>
    ${all.length ? `<div class="row xs" style="margin:8px 0 2px;gap:6px"><button class="chip ${S.byMeal ? "" : "on"}" data-act="byMeal" data-v="0">Tout</button><button class="chip ${S.byMeal ? "on" : ""}" data-act="byMeal" data-v="1">Par repas</button>${all.length ? `<button class="ghost small" style="margin-left:auto" data-act="favMeal" data-v="__all">★ Favori</button>` : ""}</div>` : ""}
    ${!all.length && (day(addDays(k, -1)).entries || []).length ? `<button class="sec" style="width:100%;margin:6px 0" data-act="copyYesterday">↺ Même chose qu'hier (${r0(dayTotals(addDays(k, -1)).kcal)} kcal) : tout copier</button>` : ""}
    ${!all.length && k <= todayKey() ? `<button class="ghost small" style="width:100%;margin:2px 0 4px" data-act="estimOpen">🤷 Journée oubliée ? Mets une estimation de tes kcal de la journée</button>` : ""}
    ${!all.length ? `<p class="mut sm">${k > todayKey() ? "Jour à venir : prépare tes repas à l'avance, ils seront comptés ce jour-là." : "Rien pour l'instant."} Touche <b>Scanner</b> en bas, ou « + Ajouter ». Pas besoin de choisir un repas.</p>` : S.byMeal ? (typeof mealGroupsHTML === "function" ? mealGroupsHTML(k, all, entryRow, T) : groups.map(([m, es]) => `<div class="xs b mut" style="margin-top:10px">${esc(mealLabel(m))} · ${r0(es.reduce((s, e) => s + (e.n.kcal || 0), 0))} kcal</div>` + es.map(entryRow).join("")).join("")) : all.map(entryRow).join("")}
    ${!S.byMeal && typeof mealHintLine === "function" ? mealHintLine(k, T) : ""}
  </div>`;
  const scale = (key, lab) => `<div><div class="xs mut">${lab}</div><div class="scale">${[1, 2, 3, 4, 5].map(i => `<button class="${d[key] === i ? "on" : ""}" data-act="setScale" data-k="${key}" data-v="${i}">${i}</button>`).join("")}</div></div>`;
  const h = new Date().getHours(); const hello = h < 6 ? "Bonne nuit" : h < 13 ? "Bonjour" : h < 19 ? "Salut" : "Bonsoir";
  return `${statusBanner()}
  ${k === todayKey() ? `<div class="hello"><img src="icons/icon-192.png" alt="" data-imgko=""><div><div class="b" style="font-size:18px">${hello} 👋</div><div class="xs mut">${fmtDay(k)} · objectif : ${esc(GOALS[profile().goal].label)}</div></div></div>
  ${onboardingHTML()}
  ${checkinCardHTML()}
  ${deloadAdvice() && !isDeloadReal() ? deloadCardHTML() : ""}
  ${bilans().length && bilanDue() ? `<button class="sec" style="width:100%;margin-bottom:8px" data-act="blOpen">📸 C'est l'heure de ton bilan de la semaine (à jeun)</button>` : ""}
  <div class="qa"><button data-act="openAdd" data-v=""><span>🍽️</span>Aliment</button><button data-act="tab" data-v="workout"><span>🏋️</span>Séance</button><button data-act="quickWeight"><span>⚖️</span>Poids</button><button data-act="tab" data-v="fridge"><span>🧊</span>Frigo</button></div>` : ""}
${weekStripHTML(k)}
  ${k > todayKey() ? "" : dailyStripHTML(d)}
  ${typeof dayTypePillHTML === "function" ? dayTypePillHTML(k) : ""}
  <div class="card" style="margin-top:4px">${typeof remainHTML === "function" ? remainHTML(t, T) : `<div class="row" style="gap:14px">
    <div class="ring">${ring(t.kcal, T.kcal, "var(--acc)")}<div class="in"><div class="big">${r0(Math.abs(left))}</div><div class="xs mut">${left >= 0 ? "kcal restantes" : "kcal en trop"}</div></div></div>
    <div class="grow" style="display:flex;flex-direction:column;gap:9px">
      <div class="xs mut">${r0(t.kcal)} / ${T.kcal} kcal${t.actKcal ? ` · sport +${r0(t.actKcal)} kcal` : ""}</div>
      ${macroBar("Protéines", t.p, T.p, "var(--p)")}${macroBar("Glucides", t.c, T.c, "var(--c)")}${macroBar("Lipides", t.f, T.f, "var(--f)")}
    </div></div>`}
    <div class="chips" style="margin-top:10px">${mini("Fibres", t.fib, FIB_GOAL)}${mini("Sucres", t.sugar, sugarMax, 1)}${mini("Sel", t.salt, 5, 1)}${mini("Saturés", t.satfat, satMax, 1)}</div>
    ${Object.keys(t.micro).length ? `<details style="margin-top:8px"><summary class="xs mut">Micronutriments (estimés pour les aliments analysés par l'IA)</summary><div class="chips" style="margin-top:6px">${Object.entries(MICRO_REFS).map(([m, [l, u, ref]]) => t.micro[m] != null ? `<span class="tag ${t.micro[m] >= ref ? "grn" : ""}">${l} ${r0(t.micro[m])}/${ref} ${u}</span>` : "").join("")}</div><p class="xs mut">Repères EFSA pour un homme adulte.</p></details>` : ""}
    <div class="row" style="margin-top:10px;gap:6px"><button class="chip" data-act="aiFinish">💡 Que manger ensuite ?</button><button class="chip" data-act="aiFridge">🧊 Recette avec mon frigo</button></div>
    ${S.aiOut.today ? `<div class="ai-out">${aiRich(S.aiOut.today)}</div>` : ""}
  </div>
  ${meals}`;
}

// ---- suivi du jour : une seule ligne de pastilles, le détail s'ouvre en feuille ----
function dailyStripHTML(d) {
  const p = profile(); const sport = (d.acts || []).reduce((t, a) => t + (+a.min || 0), 0);
  const pill = (ico, val, ph) => `<button class="dpill ${val ? "" : "empty"}" data-act="openDaily">${ico} ${esc(val || ph)}</button>`;
  return `<div class="dstrip">${pill("⚖️", typeof weightPillVal === "function" ? weightPillVal(d, S.day) : d.weight ? uBk(r1(d.weight)) : "", "Poids")}${pill("👣", d.steps ? d.steps.toLocaleString("fr-FR") : "", "Pas")}${pill("😴", d.sleep ? d.sleep + " h" : "", "Sommeil")}${pill("⚽", sport ? sport + " min" : "", "Sport")}${p.moodTrack ? pill("🙂", d.mood ? d.mood + "/5" : "", "Humeur") : ""}</div>`;
}
function dailySheet() {
  const d = day(S.day); const p = profile();
  const scale = (key, lab) => `<div><div class="xs mut">${lab}</div><div class="scale">${[1, 2, 3, 4, 5].map(i => `<button class="${d[key] === i ? "on" : ""}" data-act="setScale" data-k="${key}" data-v="${i}">${i}</button>`).join("")}</div></div>`;
  return `<div class="row between"><h2>Suivi du jour</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    ${d.health ? `<div class="banner health">❤️ Apple Santé : ${d.steps ? esc(d.steps.toLocaleString("fr-FR")) + " pas · " : ""}${esc(d.health.active)} kcal actives${d.sleep ? " · sommeil " + esc(d.sleep) + " h" : ""}</div>` : ""}
    <div class="row"><div class="grow"><label>Poids (au réveil, à jeun, après les toilettes)</label><input id="inW" type="number" step="0.1" inputmode="decimal" value="${uBVal(d.weight) || ""}" placeholder="${uB() === "lb" ? "176.4" : "80.2"}"></div>
    <div class="grow"><label>Pas</label><input id="inSteps" type="number" inputmode="numeric" value="${esc(d.steps || "")}" placeholder="8500"></div>
    <div class="grow"><label>Sommeil (h)</label><input id="inSleep" type="number" step="0.25" inputmode="decimal" value="${esc(d.sleep || "")}" placeholder="7.5"></div></div>
    <button style="width:100%;margin-top:8px" data-act="saveDaily">Enregistrer</button>
    <h3 style="margin-top:14px">Sport en plus (foot, padel…)</h3>
    ${(d.acts || []).map((a, i) => `<div class="entry"><span>${esc(a.type)} · ${esc(a.min)} min</span><span>${r0(a.kcal)} kcal <button class="danger small" data-act="delAct" data-v="${i}">✕</button></span></div>`).join("")}
    <div class="row" style="margin-top:6px"><select id="actType">${Object.keys(ACTIVITIES).map(a => `<option>${a}</option>`).join("")}</select><input id="actMin" type="number" inputmode="numeric" placeholder="min" style="width:80px"><button class="small" data-act="addAct">Ajouter</button></div>
    ${p.moodTrack ? `<div style="display:grid;gap:8px;margin-top:14px">${scale("mood", "Humeur")}${scale("energy", "Énergie")}${scale("stress", "Stress")}</div>` : ""}
    <details style="margin-top:14px"><summary class="xs mut">Options</summary>
      <label class="row" style="margin-top:8px;gap:6px"><input type="checkbox" style="width:auto" data-act="moodTrack" ${p.moodTrack ? "checked" : ""}> Noter aussi humeur, énergie et stress</label>
      <label class="row" style="margin-top:8px;gap:6px"><input type="checkbox" style="width:auto" data-act="toggleIncomplete" ${d.incomplete ? "checked" : ""}> Journée mal notée (ignorée par le calcul adaptatif)</label></details>`;
}

function onboardingHTML() {
  if (LS_get("muscu_onb_hide")) return "";
  const st = [];
  st.push({ ok: !!Store.get("profile", {}).weight, t: "Vérifier ton profil (poids, objectif)", act: "tab", v: "profile" });
  if (typeof Sync !== "undefined") { st.push({ ok: !!Sync.sess(), t: "Créer ton compte pour synchroniser iPhone ↔ Mac", act: "tab", v: "profile" }); st.push({ ok: !!(Store.get("settings", {}).geminiKey), t: "Ajouter ta clé IA (photos, recettes, coach)", act: "tab", v: "profile" }); }
  if (typeof SP !== "undefined" && SP.clientId()) st.push({ ok: !!SP.tok(), t: "Connecter Spotify (facultatif)", act: "spLogin", v: "" });
  st.push({ ok: Store.ids("d-").some(id => (Store.get(id).entries || []).length), t: "Noter ton premier repas", act: "openAdd", v: "" });
  st.push({ ok: Store.ids("w-").length > 0, t: "Lancer ta première séance", act: "tab", v: "workout" });
  if (st.every(s => s.ok)) return "";
  const n = st.filter(s => s.ok).length;
  return `<div class="card steps"><div class="row between"><h3 style="margin:0">Bien démarrer · ${n}/${st.length}</h3><button class="ghost small" data-act="onbHide">Masquer</button></div>
    ${st.map((s, i) => `<div class="step ${s.ok ? "done" : ""}"><div class="num">${s.ok ? "✓" : i + 1}</div><div class="grow sm ${s.ok ? "mut" : ""}">${s.t}</div>${s.ok ? "" : `<button class="small sec" data-act="${s.act}" data-v="${s.v}">Go</button>`}</div>`).join("")}</div>`;
}
function LS_get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
// ---------- Feuille d'ajout ----------
function addSheet() {
  const A = S.add;
  if (A.sel && A.oilEdit && typeof oilPanelHTML === "function" && oilState()) return oilPanelHTML(); // huile de cuisson (huile.js)
  const tabs = [["search", "Rechercher"], ["scan", "📷 Scanner"], ["photo", "Photo du plat"], ["ia", "Décrire (IA)"], ["recipes", "Recettes"], ["fav", "Favoris"], ["quick", "⚡ Rapide"]];
  let body = "";
  if (A.items) body = pendingItemsHTML();
  else if (A.sel) body = selFoodHTML();
  else if (A.tab === "search") {
    const res = A.offRes || searchFoods(A.q);
    body = `<input id="q" placeholder="ex. poulet, riz, skyr…" value="${esc(A.q)}" autocomplete="off" data-input="q">
      <div class="mut xs" style="margin:6px 0" id="qcount">${A.q ? res.length + " résultat(s)" : "Récents"}</div>
      <div id="qres">${foodList(res)}</div>
      ${HAS_OFF && A.q ? `<button class="sec small" style="margin-top:8px;width:100%" data-act="offSearch" ${A.offBusy ? "disabled" : ""}>${A.offBusy ? '<span class="spin"></span>' : "🔎 Produits de marque (en ligne) : « " + esc(A.q) + " »"}</button>` : ""}
      <div class="mut xs" style="margin-top:8px">Pas trouvé ? Utilise « Décrire (IA) » ou « Code-barres » : l'aliment sera ensuite enregistré dans tes aliments.</div>`;
  } else if (A.tab === "ia") {
    body = `<label>Décris ce que tu as mangé (utilise le micro du clavier pour dicter)</label><textarea id="iaTxt" placeholder="ex. 200 g de riz, un blanc de poulet, une cuillère d'huile d'olive et un skyr">${esc(A.note)}</textarea>
      <button style="margin-top:8px;width:100%" data-act="aiText" ${A.busy ? "disabled" : ""}>${A.busy ? '<span class="spin"></span> Analyse…' : "Analyser"}</button>`;
  } else if (A.tab === "photo") {
    body = `<label class="btn" style="display:block;text-align:center">📷 Prendre / choisir une photo<input type="file" accept="image/*" capture="environment" data-file="photo" style="display:none"></label>
      ${A.img ? `<img class="thumb" src="${A.img}">` : ""}
      <label>Précision (optionnel)</label><input id="photoNote" placeholder="ex. cuit à l'huile, sauce à part…" value="${esc(A.note)}">
      <button style="margin-top:8px;width:100%" data-act="aiPhoto" ${!A.blob || A.busy ? "disabled" : ""}>${A.busy ? '<span class="spin"></span> Analyse…' : "Estimer les calories"}</button>`;
  } else if (A.tab === "scan") {
    const sc = A.scan || {};
    body = sc.step === "label" ? labelStepHTML(sc, A) // produit inconnu : saisie à la main + photo IA (scanner.js, lot L0)
      : `${A.busy ? `<p class="c"><span class="spin"></span> Recherche du produit…</p>` : ""}
        <button style="width:100%;font-size:17px;padding:16px" data-act="scanLive">📷 Scanner le code-barres</button>
        <p class="xs mut c" style="margin:6px 0 14px">La caméra s'ouvre et lit le code toute seule.</p>
        <label class="btn" style="display:block;text-align:center;background:var(--chip);color:var(--txt)">📸 Photo du produit et/ou de ses valeurs nutritionnelles<input type="file" accept="image/*" multiple data-file="prodphotos" style="display:none"></label>
        <p class="xs mut c" style="margin:6px 0 14px">1 à 3 photos : l'avant du paquet, le tableau « Información nutricional »… L'IA lit le nom et les valeurs.</p>
        <div class="row"><label class="btn sec small" style="background:var(--chip);color:var(--txt);white-space:nowrap">Photo du code<input type="file" accept="image/*" capture="environment" data-file="barcode" style="display:none"></label><input id="bcManual" inputmode="numeric" placeholder="ou tape le code"><button class="small sec" data-act="bcManual">OK</button></div>`;
  } else if (A.tab === "quick" && typeof quickAddHTML === "function") { body = quickAddHTML();
  } else if (A.tab === "recipes") { body = recipesTabHTML();
  } else if (A.tab === "fav") {
    const favs = Store.get("favs", { items: [] }).items || [];
    body = favs.length ? favs.map(f => `<div class="entry"><div><div>${esc(f.name)}</div><div class="mut xs">${f.entries.length} aliment(s) · ${r0(f.entries.reduce((s, e) => s + scaleNutr(e.per100, e.g).kcal, 0))} kcal</div></div><div class="row"><button class="danger small" data-act="delFav" data-v="${esc(f.id)}">✕</button><button class="small" data-act="addFav" data-v="${esc(f.id)}">Ajouter</button></div></div>`).join("")
      : `<p class="mut sm">Aucun favori. Dans l'écran Aujourd'hui, touche ★ sur un repas pour l'enregistrer.</p>`;
  }
  return `<div class="row between"><h2>Ajouter un aliment</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    <div class="chips" style="margin:6px 0 10px"><span class="xs mut" style="align-self:center">Repas (facultatif) :</span>${["", ...MEALS].map(m => `<button class="chip ${A.meal === m ? "on" : ""}" data-act="addMeal" data-v="${m}">${mealLabel(m)}</button>`).join("")}</div>
    ${A.items || A.sel ? "" : `<div class="chips" style="margin-bottom:10px">${tabs.map(([k, l]) => `<button class="chip ${A.tab === k ? "on" : ""}" data-act="addTab" data-v="${k}">${l}</button>`).join("")}</div>`}
    ${A.err ? `<div class="banner err">${esc(A.err)}</div>` : ""}${body}`;
}
function foodList(res) {
  return res.map((f, i) => `<div class="entry" data-act="selFood" data-i="${i}"><div><div>${esc(f.name)}${typeof alPill === "function" ? alPill(f) : ""}${f.brand ? ` <span class="mut xs">${esc(f.brand)}</span>` : ""}</div><div class="mut xs">${r0(f.per100.kcal)} kcal · P ${r1(f.per100.p)} · G ${r1(f.per100.c)} · L ${r1(f.per100.f)} /100 g${f.src === "perso" ? " · mes aliments" : f.src === "récent" ? " · récent" : f.src === "off" ? " · produit de marque" : ""}${typeof pnFoodTag === "function" ? pnFoodTag(f) : ""}</div></div><div class="mut">›</div></div>`).join("") || `<p class="mut sm">Aucun résultat.</p>`;
}
function selFoodHTML() {
  const f = S.add.sel, g = +S.add.g || 0, n = scaleNutr(f.per100, g);
  const ports = portionsFor(f);
  return `<h3>${esc(f.name)}${typeof alPill === "function" ? alPill(f) : ""}</h3>${typeof pnFoodLine === "function" ? pnFoodLine(f) : ""}<div class="mut xs">${r0(f.per100.kcal)} kcal / 100 g${f.brand ? " · " + esc(f.brand) : ""}</div>${typeof alSourceLine === "function" ? alSourceLine(f) : ""}
    <label>Portion</label><div class="chips">${ports.map(([l, v]) => `<button class="chip ${+S.add.g === v ? "on" : ""}" data-act="gSet" data-v="${esc(v)}">${esc(portionNom(l))} <span class="xs" style="opacity:.7">${esc(v)} g</span></button>`).join("")}</div>
    <label>Quantité (g)</label><div class="stepper"><button data-act="gStep" data-v="-10">−</button><input id="gIn" type="number" inputmode="decimal" value="${g}" data-input="g"><button data-act="gStep" data-v="10">+</button></div>
    <div class="row xs" style="gap:6px;margin-top:6px"><span class="mut">Nombre :</span>${[0.5, 1, 2, 3].map(k => `<button class="chip" data-act="gMul" data-v="${k}">×${k}</button>`).join("")}</div>
    ${typeof portionGoalHTML === "function" ? portionGoalHTML(f) : ""}
    ${typeof oilLineHTML === "function" ? oilLineHTML() : ""}
    <div class="card" style="margin-top:10px" id="selN">${typeof oilSelN === "function" ? oilSelN() : `<b>${r0(n.kcal)} kcal</b> · P ${r1(n.p)} g · G ${r1(n.c)} g · L ${r1(n.f)} g`}</div>
    <div class="row"><button class="sec grow" data-act="selBack">Retour</button><button class="grow" data-act="selAdd">${typeof oilAddLabel === "function" ? oilAddLabel() : "Ajouter"}</button></div>`;
}
function pendingItemsHTML() {
  const A = S.add; const it = A.items;
  const tot = it.reduce((s, x) => s + (x.per100?.kcal || 0) * x.grams / 100, 0);
  return `${A.img ? `<img class="thumb" src="${A.img}">` : ""}<h3>Vérifie et ajuste les quantités</h3>
    ${it.map((x, i) => `<div class="entry"><div class="grow"><div>${esc(x.name)} ${x.confidence && x.confidence !== "haute" ? `<span class="tag org">confiance ${esc(x.confidence)}</span>` : ""}</div><div class="mut xs">${r0((x.per100?.kcal || 0) * x.grams / 100)} kcal · P ${r1((x.per100?.p || 0) * x.grams / 100)} g</div>${typeof pnFoodLine === "function" ? pnFoodLine(x) : ""}</div>
      <input type="number" inputmode="decimal" value="${r0(x.grams)}" style="width:76px" data-input="itemG" data-i="${i}"><span class="xs mut">g</span><button class="danger small" data-act="delItem" data-v="${i}">✕</button></div>`).join("")}
    ${A.aiNote ? `<p class="xs mut">${esc(A.aiNote)}</p>` : ""}
    <div class="b" style="margin:8px 0">Total : ${r0(tot)} kcal</div>
    <label class="row" style="gap:6px"><input type="checkbox" id="saveFoods" style="width:auto" checked> Enregistrer ces aliments dans « mes aliments »</label>
    <div class="row" style="margin-top:10px"><button class="sec grow" data-act="itemsCancel">Annuler</button><button class="grow" data-act="itemsAdd">Ajouter au repas</button></div>`;
}
function editEntrySheet(id) {
  return () => {
    const d = day(S.day); const e = (d.entries || []).find(x => x.id === id); if (!e) return "";
    return `<div class="row between"><h2>${esc(e.name)}</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
      <label>Quantité (g)</label><input id="eg" type="number" inputmode="decimal" value="${esc(e.g)}">
      <label>Repas (facultatif)</label><select id="em"><option value="">Sans repas</option>${MEALS.map(m => `<option ${m === e.meal ? "selected" : ""}>${m}</option>`).join("")}</select>
      <p class="sm mut">${[["", "kcal", " kcal"], ["P ", "p", ""], ["G ", "c", ""], ["L ", "f", ""]].map(([a, k, u]) => a + (e.per100[k] == null ? "?" : k === "kcal" ? r0(e.per100[k]) : r1(e.per100[k])) + u).join(" · ")} pour 100 g</p>${fiHas(e) ? `<button class="sec" style="width:100%;margin-bottom:10px" data-act="fiOpen" data-src="entry" data-v="${esc(id)}">Voir la recette ›</button>` : ""}
      <div class="row"><button class="danger grow" data-act="delEntry" data-v="${esc(id)}">Supprimer</button><button class="sec grow" data-act="entryToFood" data-v="${esc(id)}">Mettre dans mes aliments</button><button class="grow" data-act="saveEntry" data-v="${esc(id)}">Enregistrer</button></div>`;
  };
}

// ===================== CARTE DES MUSCLES =====================
const MUSC_FRONT = [["traps_up", 40, 26, 6, 2.3, 22], ["delt_ant", 33, 32, 3.5, 5.5, 20], ["delt_lat", 28.5, 33, 3, 6, 8], ["pec_up", 42, 35, 7.5, 3, -8], ["pec_mid", 42, 42, 8, 4.5, 0],
  ["biceps_long", 25.5, 48, 1.8, 8, 8], ["biceps_short", 27.8, 48, 1.8, 8, 8], ["brachialis", 23.4, 58.5, 1.6, 4, 8], ["brachioradialis", 21.6, 72, 2.2, 7, 8], ["forearm", 24.6, 82, 2.2, 8, 8],
  ["abs", 50, 62, 5.5, 15, 0, 1], ["obliques", 38.5, 66, 3, 10, 5], ["quads", 42.5, 124, 5.5, 17, -3], ["adductors", 47.6, 116, 2.3, 10, -8], ["calves", 40, 170, 2.6, 12, 0]];
const MUSC_BACK = [["traps_up", 42, 26, 7, 2.6, 18], ["traps_mid", 44, 38, 5, 5, 0], ["traps_low", 46, 50, 3, 7, -15], ["rot_cuff", 37, 40, 4.5, 3.5, 0], ["delt_post", 30, 33, 3.8, 5, -15],
  ["delt_lat", 27, 33, 2.6, 5.5, 8], ["teres", 34, 47, 4, 2, 30], ["lats", 38.5, 58, 5.5, 12, -14], ["erectors", 47.2, 76, 2.2, 11, 0], ["triceps_long", 27, 48, 1.9, 8, 8],
  ["triceps_latmed", 24.4, 50, 1.8, 7, 8], ["forearm", 21.6, 78, 2.4, 10, 8], ["glutes_med", 40, 96, 5, 3.2, -10], ["glutes_max", 43.5, 106, 6.5, 7, 0], ["hamstrings", 43, 130, 5.2, 15, -3], ["calves", 42, 165, 4, 11, 0]];
function muscleSVG(prim = [], sec = [], focus = [], mini = false, colors = null) {
  const cls = id => "m" + (prim.includes(id) ? " prim" : sec.includes(id) ? " sec" : "") + (focus.includes(id) ? " focus" : "");
  const shapes = (list, ox) => list.map(([id, cx, cy, rx, ry, rot, single]) => {
    const one = (x, r) => `<ellipse class="${cls(id)}" ${colors && colors[id] ? `style="fill:${colors[id]};opacity:.9"` : ""} cx="${ox + x}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${ox + x} ${cy})"><title>${MUSCLES[id][0]}</title></ellipse>`;
    return single ? one(cx, rot) : one(cx, rot) + one(100 - cx, -rot);
  }).join("");
  const sil = ox => {
    const L = (x1, y1, x2, y2, w) => `<line class="sil" x1="${ox + x1}" y1="${y1}" x2="${ox + x2}" y2="${y2}" stroke-width="${w}"/><line class="sil" x1="${ox + 100 - x1}" y1="${y1}" x2="${ox + 100 - x2}" y2="${y2}" stroke-width="${w}"/>`;
    return `<circle class="sil" cx="${ox + 50}" cy="13" r="8" stroke-width="1.2"/><path class="sil" stroke-width="1.2" d="M${ox + 33},27 Q${ox + 50},22 ${ox + 67},27 L${ox + 66},62 Q${ox + 63},86 ${ox + 64},100 L${ox + 36},100 Q${ox + 37},86 ${ox + 34},62 Z"/>` +
      L(30, 30, 24.5, 66, 1.2) + L(24.5, 66, 21, 100, 1.2) + L(43, 100, 42.5, 148, 1.2) + L(42.5, 148, 42, 192, 1.2);
  };
  return `<svg class="musc" viewBox="0 0 210 196" style="width:100%;max-width:420px;display:block;margin:auto">${sil(0)}${shapes(MUSC_FRONT, 0)}${sil(110)}${shapes(MUSC_BACK, 110)}
    ${mini ? "" : `<text x="50" y="195" font-size="6" text-anchor="middle" fill="var(--mut)">Face</text><text x="160" y="195" font-size="6" text-anchor="middle" fill="var(--mut)">Dos</text>`}</svg>`;
}
// fiche exercice (exMuscleSheet) : voir program.js (section Muscu)

// ===================== SÉANCE =====================
function viewWorkout() {
  const w = liveWorkout(); const mode = S.wMode || "list";
  const spb = typeof spBarHTML === "function" ? spBarHTML() : "";
  const toggle = spb + `<div class="chips" style="margin-bottom:10px"><button class="chip ${mode === "list" ? "on" : ""}" data-act="wMode" data-v="list">Liste</button><button class="chip ${mode === "3d" ? "on" : ""}" data-act="wMode" data-v="3d">Salle 3D</button></div>`;
  if (mode === "3d") return `${statusBanner()}<div class="row between"><h1>${w ? esc(w.name) : "Salle 3D"}</h1>${w ? `<span class="mut" id="wTimer">${fmtDur(sxDurMs(w, Date.now()))}</span>` : ""}</div>${toggle}${w && typeof sxTopHTML === "function" ? sxTopHTML(w) : ""}
    <div class="${S.gymFull ? "gymfs" : "gymbox"}"><div id="scene3d" style="height:100%;width:100%;overflow:hidden;background:var(--chip)"></div>
      <button class="gymfsbtn" data-act="gymFull" title="${S.gymFull ? "Quitter le plein écran" : "Plein écran"}">${S.gymFull ? "✕ Fermer" : "⛶ Plein écran"}</button>
    <div class="row gymctl" style="gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center"><span class="xs mut">Noms :</span>${[["auto", "Sans chevauchement"], ["all", "Tous"], ["none", "Aucun"]].map(([k, l]) => `<button class="chip ${(S.gymNames || "auto") === k ? "on" : ""}" data-act="gymNames" data-v="${k}">${l}</button>`).join("")}
      <select data-act="gymGoto" style="width:auto;margin-left:auto"><option value="">Aller à une machine…</option>${GYM_MACHINES.map(m => `<option value="${m.id}">${esc(m.label)}</option>`).join("")}</select></div></div>
    <p class="xs mut c">Touche une machine → choisis l'exercice → note tes séries. Trackpad : tourne 2 doigts pour faire pivoter la salle, pince pour zoomer, glisse pour te déplacer.</p>
    ${w ? `<div class="card"><h3>Dans cette séance</h3>${(w.ex || []).filter(e => !e.hidden).map(e => `<div class="entry" data-act="gymPickEx" data-v="${esc(e.id)}"><span class="sm">${esc(getEx(e.id).name)}</span><span class="xs mut">${workSets(e).length} série(s) ›</span></div>`).join("") || `<p class="mut sm">Aucun exercice.</p>`}
      <button style="width:100%;margin-top:8px" data-act="finishAsk">Terminer la séance</button></div>` : ""}`;
  if (w) return toggle + liveView(w);
  // la liste « Historique » (30 dernières séances) a été retirée le 29/11 (choix A de Vuthy) :
  // toutes les séances sont dans Progrès → Séances, rangées par mois, sans limite.
  const P = program();
  // bloc 2 (01/12) : le programme actif propose la prochaine séance dans l'ordre, « Changer de séance » dessous (progs.js)
  if (typeof progSeanceHTML === "function") return `${statusBanner()}<h1>Séance</h1>${toggle}${typeof painFollowHTML === "function" ? painFollowHTML() : ""}${typeof autoClosedHTML === "function" ? autoClosedHTML() : ""}${progSeanceHTML()}${deloadCardHTML()}`; // carte « Récupération des muscles » retirée de l'affichage le 05/12 (Vuthy : « je ne veux pas voir le corps en 3D » pour l'instant) ; son code reste (recoveryCardHTML, recipes.js)
  return `${statusBanner()}<h1>Séance</h1>${toggle}${typeof painFollowHTML === "function" ? painFollowHTML() : ""}${deloadCardHTML()}
    <div class="card"><h2>Démarrer</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${Object.keys(P).map(n => `<button data-act="startW" data-v="${esc(n)}">${esc(n)}</button>`).join("")}</div>
    <p class="xs mut">Ton programme est préchargé. Pendant la séance, « Remplacer… » (fiche de l'exercice) change un exercice.</p>
    <button class="sec" style="width:100%;margin-top:6px" data-act="genOpen">✨ Créer un programme pour ma salle</button></div>`;
}
function liveView(w) {
  const P = program()[w.name] || {};
  const warm = P.warmup ? `<div class="card"><label class="row" style="gap:10px;color:var(--txt);font-size:15px;margin:0"><input type="checkbox" style="width:22px;height:22px" data-act="warmAll" ${w.warmDone ? "checked" : ""}> <b>Échauffement fait</b></label>
    <details style="margin-top:6px"><summary class="xs mut">Voir le détail (poulie, unilatéral, ~8 reps léger)</summary><ul class="sm" style="margin:6px 0 0">${WARMUP_UPPER.map(([n]) => `<li>${esc(n)}</li>`).join("")}</ul></details></div>` : "";
  // « Modifier » à côté du titre (livraison 4, maquette B) : liste compacte ≡ − + OK ; les cartes n'ont aucun bouton en plus
  return `${statusBanner()}<div class="row between"><h1>${esc(w.name)}</h1><div class="row" style="gap:12px;align-items:center"><span class="mut" id="wTimer">${fmtDur(Date.now() - w.start)}</span><button class="ghost small wedit" data-act="editW">Modifier</button></div></div>
    ${typeof lieuJourHTML === "function" ? lieuJourHTML(w) : "" /* « Ma salle », lot D : « Aujourd'hui : en salle ▾ » (sallevue.js) */}
    <div class="xs mut" style="margin:-6px 0 8px">🔥 Séance : ≈ <b>${r0(workoutKcal(w))} kcal</b> dépensées par les séries (≈ ${r0(workoutKcalGross(w))} kcal avec ton métabolisme de repos) · <a href="#" data-act="energyInfo" style="color:var(--acc)">calcul</a></div>
    <div class="row sm" style="margin:-4px 0 10px"><span class="mut">Date :</span><input type="date" id="wDate" value="${dateKey(new Date(w.start))}" style="width:auto;padding:5px 8px" max="${todayKey()}"><span class="xs mut">(change-la pour noter une séance passée)</span></div>
    ${warm}${(w.ex || []).map((e, i) => e.hidden ? "" : exCard(w, e, i)).join("")}
    <button class="sec" style="width:100%;margin-bottom:10px" data-act="addEx">+ Ajouter un exercice</button>
    <div class="card"><label>Notes de séance</label><textarea id="wNotes" placeholder="sensations, douleurs, machine prise…">${esc(w.notes || "")}</textarea>
    <div class="row" style="margin-top:10px"><button class="danger grow" data-act="cancelW">Abandonner</button><button class="grow" data-act="finishAsk">Terminer la séance</button></div></div>`;
}
// carte d'exercice en séance (exCard) : voir program.js (section Muscu)
function exPickerSheet(mode, idx) {
  if (mode === "add") return exAddSheet;
  return () => {
    const list = (ALTERNATIVES[liveWorkout().ex[idx].id] || []).map(getEx);
    const cats = [...new Set(list.map(x => x.cat))];
    return `<div class="row between"><h2>Choisir une variante</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
      <div id="exList">${cats.map(c => `<h3 style="margin-top:12px">${esc(c)}</h3>` + list.filter(x => x.cat === c).map(x => `<div class="entry" data-act="pickEx" data-v="${esc(x.id)}" data-mode="${mode}" data-i="${idx ?? ""}"><div><div>${esc(x.name)}</div><div class="xs mut">${x.prim.map(m => MUSCLES[m]?.[0]).join(", ")}</div></div><div class="mut">+</div></div>`).join("")).join("")}</div>`;
  };
}
// ===================== « AJOUTER UN EXERCICE » (bloc Exercices, livraison 2, maquette recherche décidée avec Vuthy le 29/11) =====================
// 3 lignes de commandes au plus : recherche sur toute la largeur ; 2 petits boutons gris « Tous les muscles ▾ » · « Filtres ▾ »
// (maquette B1 façon Hevy, validée par Vuthy le 09/12 : les anciens boutons étaient « beaucoup trop gros » ; les pastilles de matériel
// sont déplacées dans la feuille Filtres avec la catégorie et le lieu) ; onglets Récents / Plus utilisés / Populaires,
// remplacés par les filtres actifs en étiquettes (« 🏠 Maison ✕ · Haltères ✕ » + nombre) dès qu'on tape ou qu'on filtre.
// Même écran que l'app iPhone (mobile/src/screens/ajout-exercice) ; recherche : exsearch.js.
// silhouette face / dos (même dessin que mobile/src/screens/ajout-exercice/body-zones.ts, repère 100 × 200)
const EX_BODY = {
  body: [[50, 15, 10], [45, 24, 10, 8], [30, 31, 40, 58], [27, 37, 8], [73, 37, 8], [16, 41, 11, 31], [73, 41, 11, 31], [13, 73, 10, 31], [77, 73, 10, 31],
    [32, 86, 36, 15], [33, 98, 15, 46], [52, 98, 15, 46], [35, 146, 12, 38], [53, 146, 12, 38], [34, 184, 13, 7], [53, 184, 13, 7]],
  front: [["Épaules (avant, côtés)", ["delt_ant", "delt_lat"], [[27, 37, 7], [73, 37, 7]]], ["Pectoraux", ["pec_up", "pec_mid"], [[34, 36, 15, 16], [51, 36, 15, 16]]],
    ["Biceps", ["biceps_long", "biceps_short", "brachialis"], [[17, 45, 9, 24], [74, 45, 9, 24]]], ["Avant-bras", ["brachioradialis", "forearm"], [[14, 76, 8, 25], [78, 76, 8, 25]]],
    ["Abdos", ["abs", "obliques"], [[39, 55, 22, 30]]], ["Quadriceps", ["quads"], [[34, 101, 13, 40], [53, 101, 13, 40]]], ["Adducteurs", ["adductors"], [[46, 102, 8, 22]]]],
  back: [["Trapèzes", ["traps_up"], [[39, 29, 22, 10]]], ["Épaules arrière", ["delt_post"], [[27, 37, 7], [73, 37, 7]]], ["Dos – largeur", ["lats", "teres"], [[31, 42, 11, 30], [58, 42, 11, 30]]],
    ["Dos – épaisseur", ["traps_mid", "traps_low"], [[43, 41, 14, 24]]], ["Lombaires", ["erectors"], [[42, 67, 16, 17]]], ["Triceps", ["triceps_long", "triceps_latmed"], [[17, 45, 9, 24], [74, 45, 9, 24]]],
    ["Avant-bras", ["brachioradialis", "forearm"], [[14, 76, 8, 25], [78, 76, 8, 25]]], ["Fessiers", ["glutes_max", "glutes_med"], [[33, 87, 34, 15]]],
    ["Ischios", ["hamstrings"], [[34, 104, 13, 38], [53, 104, 13, 38]]], ["Mollets", ["calves"], [[36, 148, 10, 32], [54, 148, 10, 32]]]],
};
const EX_EQ_TXT = { poulie: "poulie", halteres: "haltères", machine: "machine", barre: "barre", corps: "poids du corps", autre: "autre matériel", kettlebell: "kettlebell", elastique: "élastique" };
function exAddData() { if (!S.exItems) { S.exItems = exPickItems(); S.exStats = exUseStats(); } return { items: S.exItems, stats: S.exStats }; }
// tri de la liste (bouton ⇅, maquette B validée par Vuthy le 09/12, idée de Strong et Liftoff) : « Populaires » (défaut) ou « A → Z » ; retenu sur l'appareil
const exAddSort = () => { try { return localStorage.getItem("muscu_exsort") === "az" ? "az" : "pop"; } catch (e) { return "pop"; } };
const exAddAz = () => exAddSort() === "az" && !(S.exQ || "").trim() && ((S.exTab || "recent") === "all" || exAddFiltering()); // liste A → Z avec lettres (jamais pendant une recherche tapée)
const exAddFilter = (mus = S.exMus) => ({ q: S.exQ || "", eq: S.exEq || null, cat: S.exCat || null, lieu: S.exLieu || null, mus: mus ? mus.muscles : null, tab: S.exTab || "recent", sort: exAddSort() });
const exAddFiltering = () => !!(S.exQ || "").trim() || !!S.exEq || !!S.exCat || !!S.exLieu || !!S.exMus;
const exAddNFilt = () => [S.exCat, S.exLieu, S.exEq].filter(Boolean).length; // filtres de la feuille Filtres (le muscle a son bouton)
// étiquettes des filtres actifs : [clé pour ✕, nom]
const exAddTags = () => [S.exMus && ["mus", S.exMus.label], S.exCat && ["cat", EX_CATS.find(p => p[0] === S.exCat)?.[1]],
  S.exLieu && ["lieu", EX_LIEUX.find(p => p[0] === S.exLieu)?.[1]], S.exEq && ["eq", EX_EQ_PILLS.find(p => p[0] === S.exEq)?.[1]]].filter(Boolean);
function exAddRow3HTML(n) {
  if (!exAddFiltering()) return `<div class="segtabs" role="tablist">${[["recent", "Récents"], ["top", "Plus utilisés"], ["all", exAddSort() === "az" ? "A → Z" : "Populaires"]].map(([k, l]) =>
    `<button role="tab" aria-selected="${(S.exTab || "recent") === k}" class="${(S.exTab || "recent") === k ? "on" : ""}" data-act="exTabSet" data-v="${k}">${l}</button>`).join("")}</div>`;
  return `<div class="exfilt">${exAddTags().map(([k, l]) => `<button class="extag" data-act="exFilterDel" data-v="${k}" aria-label="Enlever le filtre ${esc(l)}">${esc(l)} ✕</button>`).join("")}<span class="xs mut">${n} exercice${n > 1 ? "s" : ""}</span></div>`;
}
function exAddListHTML(list) {
  const { stats } = exAddData();
  if (!list.length) { const tags = exAddTags(); // 0 résultat avec des filtres : on dit lesquels enlever, et un bouton pour tous les enlever
    if (tags.length) return `<p class="sm mut c exnone" style="margin:24px 8px 10px">Aucun exercice. Enlève un filtre (${tags.map(t => "« " + esc(t[1]) + " »").join(", ")})${(S.exQ || "").trim() ? " ou vérifie l'orthographe" : ""}.</p>
      <div class="c"><button class="sec small" data-act="exFiltAllDel">Enlever les filtres</button></div>`;
    return `<p class="sm mut c exnone" style="margin:24px 8px">${exAddFiltering() ? "Aucun exercice. Vérifie l'orthographe, ou crée-le avec « Créer + »." : (S.exTab || "recent") === "recent" ? `Tes exercices récents apparaîtront ici. Cherche un exercice, ou ouvre « ${exAddSort() === "az" ? "A → Z" : "Populaires"} ».` : "Aucun exercice pour l'instant."}</p>`; }
  if (S.exPickFor === "cx" && S.cx?.id) list = list.filter(x => x.id !== S.cx.id); // pas son propre modèle
  const row = x => { const n = stats[x.id]?.n || 0;
    const sub = x.sub || [MUSCLES[x.prim[0]]?.[1] || "", EX_EQ_TXT[exEqOf(x)] || ""].filter(Boolean).join(" · ") + (n ? ` · utilisé ${n} fois` : "");
    // « ★ populaire » : exercices essentiels du catalogue (popNiv 0), maquette B1 du 09/12
    const star = x.popNiv === 0 ? ` · <span class="expop">★ populaire</span>` : "";
    return `<div class="entry exrow" data-act="pickEx" data-v="${esc(x.id)}" data-eq="${esc(exEqOf(x))}" data-mode="add">${x.img ? `<div class="exvt"><img src="${esc(exThumb(x.img))}" loading="lazy" alt="" data-imgko=""></div>` : `<div class="exvt"></div>`}
      <div class="grow"><div class="b">${esc(x.name)}</div><div class="xs mut">${esc(sub)}${star}</div></div>${x.anim ? `<span class="exanim" title="mannequin animé">🎬</span>` : ""}</div>`; };
  if (!exAddAz()) return list.map(row).join("");
  // A → Z (09/12) : un titre par lettre ; à droite, la colonne des lettres présentes (toucher ou glisser = sauter à la lettre, comme Strong).
  // Le badge « ★ populaire » reste affiché (demande de Vuthy) : seul l'ordre change.
  const secs = exAzSections(list);
  return `<div class="exazwrap"><div class="grow">${secs.map(g => `<div class="exazh" id="exaz-${g.letter === "#" ? "num" : g.letter}" data-azl="${g.letter}" role="heading" aria-level="3">${g.letter}</div>${g.data.map(row).join("")}`).join("")}</div>
    <nav class="exaz" aria-label="Aller à une lettre">${secs.map(g => `<button type="button" data-act="exAzGo" data-v="${g.letter}" aria-label="Lettre ${g.letter === "#" ? "chiffres" : g.letter}">${g.letter}</button>`).join("")}</nav></div>`;
}
// colonne de lettres : sauter à la section (le défilement se fait dans la feuille) ; glisser le doigt dessus = passer de lettre en lettre
function exAzJump(l) { const h = [...document.querySelectorAll("#exList .exazh")].find(e => e.dataset.azl === l), sh = h && h.closest(".sheet"); if (!h || !sh) return;
  sh.scrollTop += h.getBoundingClientRect().top - sh.getBoundingClientRect().top; }
let exAzDrag = null; // { col, last }
function exAzAt(col, y) { const bs = [...col.querySelectorAll("button")]; if (!bs.length) return null; const r = col.getBoundingClientRect();
  const i = Math.max(0, Math.min(bs.length - 1, Math.floor((y - r.top) / (r.height / bs.length)))); return bs[i].dataset.v; }
document.addEventListener("pointerdown", e => { const col = e.target.closest && e.target.closest(".exaz"); if (!col) return;
  exAzDrag = { col, last: null }; try { col.setPointerCapture(e.pointerId); } catch (er) {} const l = exAzAt(col, e.clientY); if (l) { exAzDrag.last = l; exAzJump(l); } });
document.addEventListener("pointermove", e => { if (!exAzDrag) return; const l = exAzAt(exAzDrag.col, e.clientY); if (l && l !== exAzDrag.last) { exAzDrag.last = l; exAzJump(l); } });
["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => { exAzDrag = null; }));
document.addEventListener("keydown", e => { if (e.key === "Escape" && S.exSortOpen) { e.preventDefault(); e.stopPropagation(); S.exSortOpen = false; renderSheet(); document.querySelector(".exsortbtn")?.focus(); } }, true);
// ===================== EXERCICE PERSO (livraison 3a, maquette B + C, choix de Vuthy le 30/11) =====================
// Nom → « Ressemble à … ? Oui / Autre… / Non » (exSuggest) ; « Non » : muscle principal sur la silhouette ; matériel ;
// « Plus d'options » replié : muscles secondaires, ce que je note, photo ou vidéo (sur l'appareil), note. Même écran que l'iPhone.
const CX_EQ = [["poulie", "Poulie"], ["halteres", "Haltères"], ["machine", "Machine"], ["barre", "Barre"], ["corps", "Corps"], ["autre", "Autre"]];
const CX_MT = [["wr", "Poids × reps"], ["r", "Reps seules"], ["lest", "Lesté (+kg)"], ["assist", "Assisté (−kg)"], ["time", "Durée"], ["dist", "Distance"]];
function cxSugHTML() {
  const c = S.cx, { items, stats } = exAddData(), byId = id => items.find(x => x.id === id);
  if (c.like) { const it = byId(c.like);
    return `<div class="cxlike card" style="padding:10px 12px"><span class="xs mut">Ressemble à…</span><div class="row" style="gap:10px;align-items:center">${it?.img ? `<div class="exvt" style="width:44px;height:44px"><img src="${esc(exThumb(it.img))}" alt="" data-imgko=""></div>` : ""}
      <div class="grow"><div class="b">${esc(c.likeName)}${it?.anim ? " 🎬" : ""}</div><div class="xs mut">reprend son mannequin, ses muscles, son repos et ses variantes</div></div>
      <button class="ghost small" data-act="cxLikeDel" aria-label="Retirer le modèle">✕</button></div><button class="ghost small" data-act="cxSugOther">Changer ›</button></div>`; }
  const sug = !c.noLike && !c.id ? exSuggest(items, c.name || "", stats) : null;
  if (sug) return `<div class="cxsug"><div class="sm">Ressemble à <b>${esc(sug.name)}</b>${sug.anim ? " 🎬" : ""} ?</div>
    <div class="chips" style="margin-top:6px"><button class="chip on" data-act="cxSugYes" data-v="${esc(sug.id)}">Oui</button><button class="chip" data-act="cxSugOther">Autre…</button><button class="chip" data-act="cxSugNo">Non</button></div></div>`;
  return `<div class="card cxrow" data-act="cxSugOther" style="padding:10px 12px;cursor:pointer"><span class="xs mut">Ressemble à… (facultatif)</span><div class="sm mut">Choisir un exercice proche ›</div></div>
    <div class="card cxrow" data-act="cxMusOpen" style="padding:10px 12px;cursor:pointer"><span class="xs mut">Muscle principal</span><div class="row between"><span class="sm ${c.prim ? "" : "mut"}">${c.prim ? esc(c.prim.label) : "Choisir"}</span><span class="sm" style="color:var(--acc)">Silhouette ›</span></div></div>`;
}
function cxSheet() {
  const c = S.cx; if (!c) return "";
  if (c.musOpen) return `<div class="row between"><button class="ghost small" data-act="cxMusBack">‹ Retour</button></div><h3 style="margin:8px 0 4px">Quel muscle ?</h3>
    <div class="exbody">${exBodySVG(EX_BODY.front, "Face")}${exBodySVG(EX_BODY.back, "Dos")}</div><p class="xs mut c" style="margin:4px 0 8px">Touche un muscle, ou son nom dessous</p>
    <div class="chips">${EX_GROUPS.map(g => `<button class="chip ${S.exMus?.key === "g:" + g.key ? "on" : ""}" data-act="exMusSet" data-k="group" data-v="${g.key}">${g.label}</button>`).join("")}</div>
    ${S.exMus && S.exMus.key.startsWith("p:") ? `<p class="b c" style="color:var(--acc);margin:10px 0 0">${esc(S.exMus.label)}</p>` : ""}
    <button style="width:100%;margin-top:12px" data-act="cxMusOk">Choisir ce muscle</button>`;
  const likeEq = c.like ? exAddData().items.find(x => x.id === c.like)?.eq : null, eq = c.eq || likeEq;
  const cta = c.id ? "Enregistrer" : c.add ? "Créer et ajouter à la séance" : "Créer";
  return `<div class="row between"><button class="ghost small" data-act="cxCancel">Annuler</button><button class="sec small" data-act="cxSaveTop">${c.id ? "Enregistrer" : "Créer"}</button></div>
    <h2 style="margin:6px 0 10px">${c.id ? "Modifier l'exercice" : "Nouvel exercice"}</h2>
    <label class="xs mut">Nom<input id="cxName" data-input="cxName" value="${esc(c.name || "")}" placeholder="Élévation latérale machine Panatta" autocomplete="off"></label>
    <div class="cxsugwrap">${cxSugHTML()}</div>
    <div class="xs mut" style="margin:10px 0 4px">Matériel</div><div class="chips">${CX_EQ.map(([k, l]) => `<button class="chip ${eq === k ? "on" : ""}" data-act="cxEq" data-v="${k}">${l}</button>`).join("")}</div>
    <details class="cxmore" ${c.more ? "open" : ""}><summary data-act="cxMore">Plus d'options <span class="xs mut">muscles · ce que je note · photo</span></summary>
      <div class="xs mut" style="margin:8px 0 4px">Muscles secondaires</div><div class="chips">${Object.entries(EX_PARTS).map(([g, ms]) => `<button class="chip ${ms.some(m => c.sec.includes(m)) ? "on" : ""}" aria-pressed="${ms.some(m => c.sec.includes(m))}" data-act="cxSec" data-v="${esc(g)}">${esc(g)}</button>`).join("")}</div>
      <div class="xs mut" style="margin:10px 0 4px">Ce que je note${c.mt ? "" : " <span class='xs'>(comme le modèle)</span>"}</div><div class="chips">${CX_MT.map(([k, l]) => `<button class="chip ${(c.mt || (c.like && getEx(c.like).mt) || "wr") === k ? "on" : ""}" data-act="cxMt" data-v="${k}">${l}</button>`).join("")}</div>
      <div class="xs mut" style="margin:10px 0 4px">Photo ou vidéo (reste sur cet appareil)</div>
      ${c.mediaUrl ? `<div class="row" style="gap:10px;align-items:center">${c.mediaKind === "video" ? `<video src="${c.mediaUrl}" muted style="width:96px;border-radius:10px"></video>` : `<img src="${c.mediaUrl}" alt="" style="width:96px;border-radius:10px">`}<button class="ghost small" data-act="cxMediaDel">Retirer</button></div>`
        : `<label class="btn sec" style="display:block;text-align:center">＋ Ajouter une photo ou une vidéo<input type="file" accept="image/*,video/*" data-file="cxMedia" style="display:none"></label>`}
      <label class="xs mut" style="display:block;margin-top:10px">Note<textarea id="cxNote" data-input="cxNote" placeholder="Siège cran 4, prise neutre">${esc(c.note || "")}</textarea></label></details>
    <p class="cxerr sm" role="alert">${esc(c.err || "")}</p>
    <button style="width:100%" data-act="cxSave">${cta}</button>`;
}
function exBodySVG(zones, label) {
  const sel = S.exMus, on = z => sel && z[1].some(m => sel.muscles.includes(m));
  const sh = (a, fill, extra = "") => a.length === 3 ? `<circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" fill="${fill}"${extra}/>` : `<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="${Math.min(6, a[2] / 2)}" fill="${fill}"${extra}/>`;
  return `<div class="c"><svg viewBox="0 0 100 200" width="120" height="240" role="img" aria-label="Silhouette, ${label.toLowerCase()}">${EX_BODY.body.map(a => sh(a, "var(--chip)")).join("")}
    ${zones.map(z => z[2].map(a => sh(a, "var(--acc)", ` data-act="exMusSet" data-k="part" data-v="${esc(z[0])}" fill-opacity="${on(z) ? 1 : 0.3}" style="cursor:pointer"`)).join("")).join("")}</svg><div class="xs mut">${label}</div></div>`;
}
function exAddSheet() {
  const { items, stats } = exAddData(), list = exSearch(items, exAddFilter(), stats);
  // « Créer + » (livraison 3a) ; en mode choix (« Ressemble à… → Autre… » du formulaire) : « Exercice proche »
  const head = `<div class="row between"><button class="ghost small" data-act="exAddCancel">Annuler</button>${S.exPickFor && S.exPickFor !== "pedit" && S.exPickFor !== "mf" ? "" : `<button class="sec small" data-act="exNewOpen">Créer +</button>`}</div>
    <h2 style="margin:6px 0 0">${S.exPickFor === "cx" ? "Exercice proche" : S.exPickFor === "mf" ? esc(mfPickTitle()) : "Ajouter un exercice"}</h2>`;
  if (S.exMusOpen) { const n = exSearch(items, Object.assign(exAddFilter(), { tab: "all" }), stats).length;
    return head + `<h3 style="margin:12px 0 4px">Quel muscle ?</h3><div class="exbody">${exBodySVG(EX_BODY.front, "Face")}${exBodySVG(EX_BODY.back, "Dos")}</div>
      <p class="xs mut c" style="margin:4px 0 8px">Touche un muscle, ou son nom dessous</p>
      <div class="chips">${EX_GROUPS.map(g => `<button class="chip ${S.exMus?.key === "g:" + g.key ? "on" : ""}" data-act="exMusSet" data-k="group" data-v="${g.key}">${g.label}</button>`).join("")}</div>
      ${S.exMus && S.exMus.key.startsWith("p:") ? `<p class="b c" style="color:var(--acc);margin:10px 0 0">${esc(S.exMus.label)}</p>` : ""}
      <button style="width:100%;margin-top:12px" data-act="exMusOk">Voir ${n} exercice${n > 1 ? "s" : ""}</button>`; }
  // feuille « Filtres » (B1, 09/12) : catégorie, lieu, matériel ; « Tout effacer » en haut, « Voir N exercices » en bas
  if (S.exFiltOpen) { const n = exSearch(items, Object.assign(exAddFilter(), { tab: "all" }), stats).length;
    const pills = (L, act, cur) => `<div class="chips">${L.map(([k, l]) => `<button class="chip ${(cur || null) === k ? "on" : ""}" aria-pressed="${(cur || null) === k}" data-act="${act}" data-v="${k || ""}">${l}</button>`).join("")}</div>`;
    return head + `<div class="row between exfhd"><h3 style="margin:12px 0 4px">Filtres</h3>${exAddNFilt() ? `<button class="ghost small" data-act="exFiltClear">Tout effacer</button>` : ""}</div>
      <div class="xs mut exfsec">Catégorie</div>${pills(EX_CATS, "exCatSet", S.exCat)}
      <div class="xs mut exfsec">Lieu</div>${pills(EX_LIEUX, "exLieuSet", S.exLieu)}
      <div class="xs mut exfsec">Matériel</div>${pills(EX_EQ_PILLS, "exEqSet", S.exEq)}
      <button style="width:100%;margin-top:16px" data-act="exFiltOk">Voir ${n} exercice${n > 1 ? "s" : ""}</button>`; }
  const nf = exAddNFilt();
  return head + `<div class="exctl exrow1"><input placeholder="🔍 « développé », « bench »…" value="${esc(S.exQ || "")}" data-input="exQ" autocomplete="off" aria-label="Chercher un exercice"></div>
    <div class="exctl exbtns"><button class="exfbtn ${S.exMus ? "on" : ""}" data-act="exMusOpen" aria-label="${S.exMus ? "Muscle choisi : " + esc(S.exMus.label) + ". Changer de muscle" : "Choisir un muscle sur la silhouette"}">${S.exMus ? esc(S.exMus.label) : "Tous les muscles"} ▾</button>
      <button class="exfbtn ${nf ? "on" : ""}" data-act="exFiltOpen" aria-label="Filtres : catégorie, lieu, matériel${nf ? ` (${nf} actif${nf > 1 ? "s" : ""})` : ""}">Filtres${nf ? ` (${nf})` : ""} ▾</button>
      <button class="exfbtn exsortbtn" data-act="exSortOpen" aria-label="Trier la liste" aria-haspopup="menu" aria-expanded="${!!S.exSortOpen}" title="Trier la liste">⇅</button>
      ${S.exSortOpen ? `<div class="exsortbg" data-act="exSortClose"></div><div class="exsortmenu" role="menu" aria-label="Trier la liste">${[["pop", "Populaires"], ["az", "A → Z"]].map(([k, l]) =>
        `<button role="menuitemradio" aria-checked="${exAddSort() === k}" data-act="exSortSet" data-v="${k}"><span class="exsortck" aria-hidden="true">${exAddSort() === k ? "✓" : ""}</span>${l}</button>`).join("")}</div>` : ""}</div>
    <div class="exctl exrow3">${exAddRow3HTML(list.length)}</div>
    <div id="exList">${exAddListHTML(list)}</div>
`;
}
// une séance terminée : la lire, la modifier, la supprimer → modifseance.js (23/12 ; avant : la feuille histSheet)

// ---------- ⓘ : bulle d'aide (05/12, demande de Vuthy : épurer les cartes) — composant partagé, à réutiliser sur toute carte ----------
// infoHeadHTML(titre, clé, explication) = titre de la carte + petit ⓘ gris discret en haut à droite. Un tap ouvre l'explication dans une petite
// bulle flottante accrochée au ⓘ, avec une pointe vers lui (05/12 soir, Vuthy : « une petite bulle … juste au-dessus », façon popover iOS) :
// juste au-dessus du ⓘ, ou en dessous s'il n'y a pas la place en haut ; elle passe par-dessus l'écran et ne pousse rien. Une seule ouverte à la fois.
// Elle se ferme par un 2e tap sur le ⓘ, un tap ailleurs, Échap (le focus revient sur le ⓘ), le défilement, un changement de taille de l'écran,
// ou quand l'écran se redessine (changement d'onglet…). Action infoTog (actions.js) ; styles .infohead, .infobtn, .infopop (theme.css).
// Accessible : vrai bouton (clavier), aria-expanded, aria-controls vers la bulle (placée juste après le titre : lue juste après le ⓘ),
// nom lu « <titre> : explications », zone tactile 44 × 44 px.
function infoBtnHTML(k, what) { return `<button type="button" class="infobtn" data-act="infoTog" data-v="${esc(k)}" aria-expanded="false" aria-controls="info-${esc(k)}" aria-label="${esc(what)} : explications" title="Explications"><span aria-hidden="true">ⓘ</span></button>`; }
function infoPanelHTML(k, html) { return `<div class="infopop" id="info-${esc(k)}" hidden>${html}</div>`; }
function infoHeadHTML(title, k, html) { return `<div class="infohead"><h2>${esc(title)}</h2>${infoBtnHTML(k, title)}</div>${infoPanelHTML(k, html)}`; }
let infoCur = null; // la bulle ouverte : { btn, pop } (une seule à la fois)
function infoHide(focus) {
  const c = infoCur; infoCur = null; if (!c) return;
  c.pop.hidden = true; c.btn.setAttribute("aria-expanded", "false");
  if (focus && c.btn.isConnected) c.btn.focus();
}
function infoShow(btn) {
  const pop = document.getElementById(btn.getAttribute("aria-controls")); if (!pop) return;
  infoHide(); infoCur = { btn, pop };
  btn.setAttribute("aria-expanded", "true"); pop.hidden = false;
  const de = document.documentElement, W = de.clientWidth, H = de.clientHeight, m = 8;
  const top0 = m + (de.classList.contains("in-phone") ? 51 : 0); // format téléphone : sous l'îlot
  const w = Math.min(280, W - 2 * m); pop.style.width = w + "px";
  const r = btn.getBoundingClientRect(), h = pop.offsetHeight, cx = r.left + r.width / 2;
  const left = Math.max(m, Math.min(cx - w / 2, W - m - w));
  const below = r.top - h < top0; // pas la place au-dessus → en dessous
  pop.classList.toggle("below", below);
  pop.style.left = left + "px";
  pop.style.top = Math.max(top0, Math.min(below ? r.bottom : r.top - h, H - m - h)) + "px";
  pop.style.setProperty("--ax", Math.round(Math.max(16, Math.min(cx - left, w - 16))) + "px"); // la pointe vise le ⓘ
}
function infoToggle(btn) { if (infoCur && infoCur.btn === btn) infoHide(); else infoShow(btn); }
if (typeof document !== "undefined") {
  const outside = e => infoCur && !(e.target && e.target.closest && e.target.closest(".infobtn, .infopop"));
  document.addEventListener("pointerdown", e => { if (outside(e)) infoHide(); }, true); // tap ailleurs
  document.addEventListener("focusin", e => { if (outside(e)) infoHide(); }); // clavier : Tab vers autre chose
  document.addEventListener("keydown", e => { if (e.key === "Escape" && infoCur) { e.preventDefault(); infoHide(true); } });
  addEventListener("scroll", e => { if (outside(e)) infoHide(); }, true); // défilement de la page (pas celui de la bulle elle-même)
  addEventListener("resize", () => infoHide());
}

// ===================== PROGRÈS =====================
// 3 onglets en haut (option 3, décidé avec Vuthy le 29/11) : Corps (bilan, poids, calories, photos) · Exercices (records récents,
// cette semaine, mes exercices : bloc 3, progres.js) · Séances (toutes les séances par mois, sans limite, et le calendrier du mois)
const PROG_TABS = [["corps", "Corps"], ["exos", "Exercices"], ["seances", "Séances"]];
const ICON_CAL = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICON_LIST = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="4" cy="6" r="1.4" fill="currentColor"/><circle cx="4" cy="12" r="1.4" fill="currentColor"/><circle cx="4" cy="18" r="1.4" fill="currentColor"/></svg>';
function viewProgress() {
  if (S.progSub && typeof progSubHTML === "function") { const sub = progSubHTML(S.progSub); if (sub) return statusBanner() + sub; } // sous-écrans (progres.js)
  const tab = PROG_TABS.some(([k]) => k === S.progTab) ? S.progTab : "corps";
  const cal = tab === "seances" && workouts().some(w => !w.live) ? `<button class="icobtn" data-act="progCal" aria-label="${S.progCal ? "Voir la liste des séances" : "Voir le calendrier du mois"}" title="${S.progCal ? "Liste" : "Calendrier"}">${S.progCal ? ICON_LIST : ICON_CAL}</button>` : "";
  const head = `${statusBanner()}<div class="row between"><h1>Progrès</h1>${cal}</div>
    <div class="segtabs" role="tablist">${PROG_TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? "on" : ""}" data-act="progTab" data-v="${k}">${l}</button>`).join("")}</div>`;
  if (tab === "seances") return head + (typeof mfWaitHTML === "function" ? mfWaitHTML() : "") + (typeof pastBtnHTML === "function" ? pastBtnHTML() : "") + (typeof albumRowHTML === "function" ? albumRowHTML() : "") + (S.progCal ? sessionsCalHTML() : sessionsListHTML()); // « ＋ Noter une séance passée » (progres.js, 04/12)
  if (tab === "corps") return `${head}
    ${bilanCardHTML()}
    <div class="card"><h2>Poids</h2>${typeof weightLineHTML === "function" ? weightLineHTML() : ""}<canvas id="chW" height="180"></canvas><p class="xs mut">Points = pesées · ligne = tendance lissée (moins sensible à l'eau et au sel).</p></div>
    <div class="card"><h2>Calories (14 derniers jours)</h2><canvas id="chK" height="180"></canvas></div>
    ${photosCardHTML()}`;
  // Exercices (bloc 3, livraison A, 03/12) : 3 cartes ; les anciennes (progression, volume, records) sont à un tap (progres.js)
  return head + progExosHTML();
}
const MOIS_LONG = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const monthOf = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const monthLabel = mk => { const [y, m] = mk.split("-").map(Number); return `${MOIS_LONG[m - 1]} ${y}`; };
// une séance dans la liste : nom, date, durée, séries, records battus ; un tap l'ouvre (comme avant)
function wRowHTML(h, rec) {
  const sets = (h.ex || []).reduce((s, e) => s + workSets(e).length, 0), n = rec[h._id] || 0;
  // séance importée d'une autre appli (recupvue.js) : petite étiquette ; durée inconnue (début = fin) : pas de « 0 min »
  return `<div class="entry" data-act="openHist" data-v="${esc(h._id)}"><div><div class="b">${esc(h.name)}${h.imp ? ' <span class="imptag">importée</span>' : ""}</div><div class="mut xs">${fmtDay(dateKey(new Date(h.start)))} · ${h.imp && !(h.end > h.start) ? "" : fmtDurH(h.end ? sxDurMs(h, h.end) : 0) + " · "}${sets} série${sets > 1 ? "s" : ""}</div></div>
    <div class="row" style="gap:8px;flex:none">${n ? `<span class="xs recn">${n} record${n > 1 ? "s" : ""}</span>` : ""}<span class="mut">›</span></div></div>`;
}
function sessionsListHTML() {
  const ws = workouts().filter(w => !w.live), rec = workoutRecords();
  if (!ws.length) return `${typeof recupEmptyHTML === "function" ? recupEmptyHTML() : ""}<div class="card"><p class="mut sm">Aucune séance enregistrée. Tes séances apparaîtront ici, rangées par mois.</p></div>`; // « Retrouve tes records d'avant » (23/12)
  const groups = []; ws.forEach(w => { const mk = monthOf(w.start), g = groups[groups.length - 1]; if (g && g.mk === mk) g.ws.push(w); else groups.push({ mk, ws: [w] }); });
  return groups.map(g => `<h3 class="mhead">${monthLabel(g.mk)} · ${g.ws.length} séance${g.ws.length > 1 ? "s" : ""}</h3><div class="card">${g.ws.map(w => wRowHTML(w, rec)).join("")}</div>`).join("");
}
// calendrier du mois (idée du calendrier de Hevy) : jours d'entraînement en couleur, tap sur un jour = la séance
function sessionsCalHTML() {
  const ws = workouts().filter(w => !w.live), rec = workoutRecords(), now = new Date(), cur = monthOf(now.getTime()), oldest = ws.length ? monthOf(ws[ws.length - 1].start) : cur;
  const mk = S.calMonth = S.calMonth || (ws.length ? monthOf(ws[0].start) : cur);
  const [y, m] = mk.split("-").map(Number), nd = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, tk = todayKey();
  const byDay = {}; ws.forEach(w => { const k = dateKey(new Date(w.start)); (byDay[k] = byDay[k] || []).push(w); });
  const inM = ws.filter(w => monthOf(w.start) === mk), perW = inM.length / ((mk === cur ? now.getDate() : nd) / 7);
  const cells = [...Array(off)].map(() => `<span></span>`).concat([...Array(nd)].map((_, d) => { const k = `${y}-${pad(m)}-${pad(d + 1)}`, has = byDay[k];
    return has ? `<button class="cd on ${k === tk ? "today" : ""}" data-act="calDay" data-v="${k}" aria-label="${fmtDay(k)} : ${esc(has.map(w => w.name).join(", "))}">${d + 1}</button>`
      : `<span class="cd ${k === tk ? "today" : ""}">${d + 1}</span>`; }));
  const sel = S.calDay && S.calDay.startsWith(mk) ? byDay[S.calDay] || [] : [];
  return `<div class="card cal"><div class="row between"><button class="ghost small" data-act="calNav" data-v="-1" aria-label="Mois précédent" ${mk > oldest ? "" : "disabled"}>‹</button><b>${monthLabel(mk)}</b><button class="ghost small" data-act="calNav" data-v="1" aria-label="Mois suivant" ${mk < cur ? "" : "disabled"}>›</button></div>
    <div class="calg">${["L", "M", "M", "J", "V", "S", "D"].map(l => `<span class="xs mut">${l}</span>`).join("")}${cells.join("")}</div>
    <p class="xs mut" style="margin:10px 0 0">${inM.length} séance${inM.length > 1 ? "s" : ""}${inM.length ? ` · ≈ ${fmtKg(Math.round(perW * 10) / 10)} par semaine` : ""}</p></div>
    ${sel.length > 1 ? `<div class="card">${sel.map(w => wRowHTML(w, rec)).join("")}</div>` : `<p class="xs mut c">Touche un jour en couleur pour ouvrir la séance.</p>`}`;
}
function drawCharts() {
  charts.forEach(c => c.destroy()); charts = [];
  if (typeof Chart === "undefined") { $$("canvas").forEach(c => c.outerHTML = `<p class="mut sm">Graphique indisponible (bibliothèque non chargée).</p>`); return; }
  const css = getComputedStyle(document.documentElement); const mut = css.getPropertyValue("--mut").trim(), line = css.getPropertyValue("--line").trim();
  Chart.defaults.color = mut; Chart.defaults.borderColor = line; Chart.defaults.font.family = "-apple-system,system-ui,sans-serif";
  // couleurs : jetons du design system (theme.js) ; _ds = rôle du jeu de données, relu si la carte devient foncée
  const CC = cv => typeof dsChartColors === "function" ? dsChartColors(cv) : { point: "#94a3b8", trend: "#2563eb", bars: "#60a5fa", target: "#f59e0b", rm: "#e5484d" };
  const ws = weightSeries(90);
  if ($("#chW")) charts.push(new Chart($("#chW"), { type: "line", data: { labels: ws.map(x => fmtDay(x.k)), datasets: [
    { label: "Pesée", data: ws.map(x => (uB() === "lb" ? uBShow(x.w) : x.w)) /* livres : unites.js */, showLine: false, pointRadius: 3, borderColor: CC($("#chW")).point, backgroundColor: CC($("#chW")).point, _ds: { borderColor: "point", backgroundColor: "point" } },
    { label: "Tendance", data: ws.map(x => uB() === "lb" ? uBShow(x.t) : r1(x.t)), pointRadius: 0, borderColor: CC($("#chW")).trend, tension: .3, _ds: { borderColor: "trend" } }] }, options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 6 } } } } }));
  const ks = [...Array(14)].map((_, i) => addDays(todayKey(), i - 13)); const T = targets();
  if ($("#chK")) charts.push(new Chart($("#chK"), { type: "bar", data: { labels: ks.map(k => fmtDay(k).split(" ").slice(0, 2).join(" ")), datasets: [
    { label: "Apports", data: ks.map(k => r0(dayTotals(k).kcal)), backgroundColor: CC($("#chK")).bars, borderRadius: 4, _ds: { backgroundColor: "bars" } },
    { type: "line", label: "Cible", data: ks.map(() => T.kcal), borderColor: CC($("#chK")).target, pointRadius: 0, borderDash: [5, 4], _ds: { borderColor: "target" } }] }, options: { plugins: { legend: { display: false } } } }));
  if ($("#chE") && S.progEx && mtOf(S.progEx) !== "wr") { const mt = mtOf(S.progEx), bw = bwNow(), h = exerciseHistory(S.progEx, typeof pgLiveId === "function" ? pgLiveId() : undefined).slice().reverse();
    // autres types de mesure : une seule courbe, la meilleure série de chaque séance (temps, reps, km, force avec le poids du corps)
    charts.push(new Chart($("#chE"), { type: "line", data: { labels: h.map(x => fmtDay(dateKey(new Date(x.date)))), datasets: [
      { label: curveLabel(mt), data: h.map(x => r1(Math.max(...x.sets.map(s => setScore(s, mt, bw))))), borderColor: CC($("#chE")).rm, tension: .25, _ds: { borderColor: "rm" } }] }, options: { plugins: { legend: { position: "bottom" } } } })); }
  else if ($("#chE") && S.progEx) { const h = exerciseHistory(S.progEx, typeof pgLiveId === "function" ? pgLiveId() : undefined).slice().reverse();
    charts.push(new Chart($("#chE"), { type: "line", data: { labels: h.map(x => fmtDay(dateKey(new Date(x.date)))), datasets: [
      { label: "1RM estimé", data: h.map(x => r1(Math.max(...x.sets.map(e1rm)))), borderColor: CC($("#chE")).rm, tension: .25, _ds: { borderColor: "rm" } },
      { label: "Charge max", data: h.map(x => Math.max(...x.sets.map(s => s.w))), borderColor: CC($("#chE")).point, borderDash: [4, 4], tension: .25, _ds: { borderColor: "point" } }] }, options: { plugins: { legend: { position: "bottom" } } } })); }
}

// ===================== COACH =====================
function computeRecos() {
  const R = []; const T = targets(); const p = profile();
  const ks = [...Array(7)].map((_, i) => addDays(todayKey(), -1 - i)).filter(k => dayTotals(k).kcal >= 800);
  if (ks.length < 4) R.push({ l: "warn", t: "Note tes repas chaque jour", x: `Seulement ${ks.length} journée(s) bien notée(s) sur les 7 derniers jours. Le calcul adaptatif de ta dépense a besoin d'au moins 10 jours notés et de pesées régulières (3-4 par semaine minimum).` });
  if (ks.length) {
    const avg = f => ks.reduce((s, k) => s + dayTotals(k)[f], 0) / ks.length;
    const ap = avg("p"), ak = avg("kcal"), af = avg("fib");
    if (ap < T.p * 0.9) R.push({ l: "bad", t: "Protéines trop basses", x: `Moyenne ${r0(ap)} g/j pour une cible de ${T.p} g (${p.protPerKg} g/kg). Les méta-analyses (Morton 2018) situent le plafond d'efficacité vers 1,6 g/kg, jusqu'à 2,2 g/kg pour être large, surtout en léger déficit. Facile à corriger : skyr, whey, blanc de poulet, œufs.` });
    else R.push({ l: "good", t: "Protéines OK", x: `Moyenne ${r0(ap)} g/j (cible ${T.p} g).` });
    const diff = ak - T.kcal;
    if (Math.abs(diff) > T.kcal * 0.1) R.push({ l: "warn", t: diff > 0 ? "Au-dessus de ta cible calorique" : "En dessous de ta cible calorique", x: `Moyenne ${r0(ak)} kcal/j pour une cible de ${T.kcal} (${diff > 0 ? "+" : ""}${r0(diff)}).` });
    if (af < 25) R.push({ l: "warn", t: "Pas assez de fibres", x: `Moyenne ${r0(af)} g/j (repère EFSA : 25 g minimum, idéal ~30 g). Solution sans effort : un bol de gazpacho ou de velouté par jour (~250-300 ml), des lentilles ou pois chiches en bocal, des fruits rouges dans le skyr, des légumes surgelés poêlés 5 min.` });
  }
  const ws = weightSeries(28);
  if (ws.length > 10) {
    const a = ws[Math.max(0, ws.length - 15)].t, b = ws[ws.length - 1].t; const rate = (b - a) / a * 100 / 2; const [lo, hi] = GOALS[p.goal].rate;
    const msg = `Tendance : ${rate > 0 ? "+" : ""}${Math.round(rate * 100) / 100} % du poids par semaine. Repère pour « ${GOALS[p.goal].label} » : entre ${lo} et ${hi} %/sem.`;
    R.push({ l: rate < lo || rate > hi ? "warn" : "good", t: rate < lo || rate > hi ? "Rythme d'évolution du poids hors cible" : "Rythme du poids cohérent avec ton objectif", x: msg });
  }
  const vol = weeklyVolume(7); const hasW = workouts().some(w => !w.live && w.start > Date.now() - 7 * 864e5);
  if (hasW) {
    const low = VOLUME_GROUPS.filter(g => vol[g] > 0 && vol[g] < 8 && !["Avant-bras", "Lombaires", "Trapèzes", "Coiffe des rotateurs", "Adducteurs"].includes(g));
    if (low.length) R.push({ l: "warn", t: "Volume bas sur certains muscles", x: `${low.map(g => `${g} (${r1(vol[g])} séries)`).join(", ")}. Les études dose-réponse (Schoenfeld 2017) montrent plus d'hypertrophie vers 10-20 séries dures/semaine. Si un de ces muscles est une priorité, ajoute 2-4 séries par semaine.` });
    const legs = vol["Quadriceps"] + vol["Ischios"];
    if (legs < 4) R.push({ l: "warn", t: "Jambes peu travaillées cette semaine", x: "Les autres sports ne remplacent pas les séries lourdes pour l'hypertrophie des jambes." });
  }
  const stal = [...new Set(workouts().flatMap(w => (w.ex || []).map(e => e.id)))].filter(stalled);
  if (stal.length) R.push({ l: "warn", t: "Stagnation détectée", x: `${stal.map(id => getEx(id).name).join(", ")} : pas de progrès du 1RM estimé sur les 3 dernières séances. Pistes : vérifie le sommeil et les protéines, change de variante, ou fais une semaine allégée (deload, −40 % de volume).` });
  const sl = [...Array(7)].map((_, i) => Store.get("d-" + addDays(todayKey(), -i))?.sleep).filter(Boolean);
  if (sl.length >= 3) { const a = sl.reduce((x, y) => x + y, 0) / sl.length; if (a < 7) R.push({ l: "warn", t: "Sommeil court", x: `Moyenne ${r1(a)} h. En dessous de 7 h, la récupération et la composition corporelle en pâtissent (en déficit, moins de sommeil = plus de muscle perdu, Nedeltcheva 2010).` }); }
  return R;
}
function viewCoach() {
  if (typeof mspAsk === "function" && mspAsk()) return statusBanner() + mspAskHTML(); // une seule question, la première fois (monsport.js)
  const T = targets(); const ad = T.adaptive; const R = computeRecos();
  return `${statusBanner()}<h1>Coach</h1>
    <div class="card"><h2>Ta dépense et tes cibles</h2>
      <div class="row wrap" style="gap:16px"><div><div class="big">${T.tdee}</div><div class="xs mut">kcal/j de dépense estimée</div></div><div><div class="big">${T.kcal}</div><div class="xs mut">kcal/j cible</div></div></div>
      <p class="sm">P ${T.p} g · G ${T.c} g · L ${T.f} g</p>
      <p class="xs mut">Source : ${esc(T.source)}. ${ad.ok ? `Apports moyens ${r0(ad.avgIntake)} kcal, poids ${ad.slopeWeek > 0 ? "+" : ""}${Math.round(ad.slopeWeek * 100) / 100} kg/sem → dépense réelle ≈ ${r0(ad.tdee)} kcal. Formule seule : ${T.formula} kcal.` : `Le mode adaptatif s'active après ~10 jours notés et 4 pesées sur 10 jours (actuellement ${ad.days} j, ${ad.weighs} pesées). Il recalcule ta vraie dépense à partir de tes apports et de l'évolution de ton poids, et ajuste tes cibles chaque semaine.`}</p></div>
    <div class="card"><h2>Recommandations</h2>${R.map(r => `<div class="reco ${r.l}"><div class="b sm">${esc(r.t)}</div><div class="sm">${esc(r.x)}</div></div>`).join("") || `<p class="mut sm">Pas encore assez de données.</p>`}</div>
    <div class="card"><h2>Bilan IA de la semaine</h2><p class="xs mut">Analyse de tes 7 derniers jours (nutrition, poids, séances, sommeil), fondée sur les études.</p>
      <button data-act="aiWeek" ${S.busy.week ? "disabled" : ""}>${S.busy.week ? '<span class="spin"></span> Analyse…' : "Lancer le bilan"}</button>${S.aiOut.week ? `<div class="ai-out">${esc(S.aiOut.week)}</div>` : ""}</div>
    <div class="card"><h2>Pose une question au coach</h2>
      ${S.chat.map(m => `<div class="ai-out" style="${m.role === "user" ? "background:var(--acc2)" : ""}">${m.role === "user" ? esc(m.content) : aiRich(m.content)}</div>`).join("")}
      <textarea id="chatIn" placeholder="ex. Est-ce que je devrais faire mes biceps avant mes triceps ? Combien de créatine par jour ?" style="margin-top:8px"></textarea>
      <div class="row" style="margin-top:6px"><button class="grow" data-act="chatSend" ${S.busy.chat ? "disabled" : ""}>${S.busy.chat ? '<span class="spin"></span>' : "Envoyer"}</button>${S.chat.length ? `<button class="sec" data-act="chatClear">Effacer</button>` : ""}</div></div>`;
}
function weekSummary() {
  const days = [...Array(7)].map((_, i) => addDays(todayKey(), -i)).reverse().map(k => { const t = dayTotals(k), d = day(k); return { jour: k, kcal: r0(t.kcal), prot: r0(t.p), gluc: r0(t.c), lip: r0(t.f), fibres: r0(t.fib), poids: d.weight || null, sommeil: d.sleep || null, pas: d.steps || null, humeur: d.mood || null, energie: d.energy || null, stress: d.stress || null, sport: (d.acts || []).map(a => a.type + " " + a.min + "min").join(", ") }; });
  const ws = workouts().filter(w => !w.live && w.start > Date.now() - 7 * 864e5).map(w => ({ seance: w.name, date: dateKey(new Date(w.start)), exercices: (w.ex || []).map(e => ({ nom: getEx(e.id).name, series: workSets(e).map(s => `${mtOf(e.id) === "wr" ? `${s.w}kg×${s.r}` : fmtSet(s, mtOf(e.id))}${s.rir != null ? "@RIR" + s.rir : ""}`) })), notes: w.notes || "" }));
  const T = targets();
  return { cibles: { kcal: T.kcal, prot: T.p, gluc: T.c, lip: T.f, depense_estimee: T.tdee, source: T.source }, jours: days, seances: ws, volume_7j: weeklyVolume(7), alertes: computeRecos().map(r => r.t) };
}

// ===================== PROFIL =====================
function viewProfile() {
  const p = profile(); const T = targets();
  const f = (id, lab, v, step = "1", extra = "") => `<div><label>${lab}</label><input id="p_${id}" type="number" step="${step}" inputmode="decimal" value="${esc(v ?? "")}" ${extra}></div>`;
  const nW = workouts().filter(w => !w.live).length, nB = (typeof bilans === "function" ? bilans().length : 0), wk = typeof weekWeights === "function" ? weekWeights(weekKey()) : { avg: null };
  const nDays = Store.ids("d-").filter(k => (Store.get(k)?.entries || []).length).length;
  return `${statusBanner()}<h1>Profil</h1>
    <div class="card profhead"><div class="row" style="gap:14px;align-items:center"><div class="avatar">👤</div><div><div class="b" style="font-size:20px">Mon profil</div>
      <div class="xs mut">${esc(p.age || "?")} ans · ${esc(p.height || "?")} cm · ${typeof weightTrendAt === "function" && weightTrendAt().trend != null ? `${uBk(weightTrendAt().trend)} tendance · pesée ${uBn(r1(weightTrendAt().raw))}` : `${uBk(wk.avg ?? r1(latestWeight()))}${wk.avg ? " (moyenne de la semaine)" : ""}`}</div><div class="xs">🎯 ${esc(GOALS[p.goal].label)} · ${T.kcal} kcal</div></div></div>
      <div class="pstats"><div><b>${nW}</b><span>séances</span></div><div><b>${nDays}</b><span>jours notés</span></div><div><b>🔥 ${typeof streakDays === "function" ? streakDays() : 0}</b><span>d'affilée</span></div><div><b>${nB}</b><span>bilans</span></div></div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px"><button class="sec small" data-act="blOpen">📸 Bilan de la semaine</button><button class="sec small" data-act="checkinHist">📋 Check-ins</button><button class="sec small" data-act="quickWeight">⚖️ Mon poids</button></div></div>
    ${typeof appModeCardHTML === "function" ? appModeCardHTML() : ""}
    ${typeof mspCardHTML === "function" ? mspCardHTML() : ""}
    <div class="card"><h2>Séance</h2><p class="xs mut" style="margin:0 0 6px">« Dernière fois » montre la même série de ta séance précédente :</p>
      <div class="chips">${[["any", "N'importe quelle séance"], ["routine", "Même routine"]].map(([k, l]) => `<button class="chip ${(p.lastScope || "any") === k ? "on" : ""}" data-act="lastScope" data-v="${k}">${l}</button>`).join("")}</div>
      <p class="xs mut" style="margin:12px 0 6px">Poids des barres, pour le calculateur de disques (la charge notée compte la barre) :</p>
      <div class="barkg">${[["barre", "Barre droite"], ["ez", "Barre EZ"], ["smith", "Smith"]].map(([k, l]) => `<label>${l}<span><input type="number" step="0.5" min="0" inputmode="decimal" data-act="barKg" data-v="${k}" value="${uWVal(barKg(k)) ?? ""}" placeholder="?"> ${uW()}</span></label>`).join("")}</div>
      <p class="xs mut" style="margin:6px 0 0">Smith : regarde l'étiquette de la machine ; mets 0 si tu ne sais pas (on compte alors juste les disques).</p>
      ${banned().size ? `<p class="xs mut" style="margin:12px 0 6px">Exercices écartés (« Ne plus jamais me proposer ») :</p>${[...banned()].map(id => `<div class="row between" style="align-items:center;margin:4px 0"><span class="sm">${esc(getEx(id).name)}</span><button class="ghost small" data-act="unban" data-v="${esc(id)}">Remettre</button></div>`).join("")}` : ""}</div>
    <div class="card"><h2>Objectif</h2><div class="chips">${Object.entries(GOALS).map(([k, g]) => `<button class="chip ${p.goal === k ? "on" : ""}" data-act="setGoal" data-v="${k}">${g.label}</button>`).join("")}</div>
      <p class="xs mut">Change quand tu veux : les cibles se recalculent tout de suite. Maintien = 0 %, Recomposition = −5 %, Masse = +8 %, Sèche = −20 % par rapport à ta dépense.</p></div>
    <div class="card"><h2>Mes infos</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 10px">
      ${f("age", "Âge", p.age)}${f("height", "Taille (cm)", p.height, "0.5")}${f("weight", `Poids de départ (${uB()})`, uBVal(p.weight), "0.1")}
      <div><label>Activité hors muscu</label><select id="p_activity">${[[1.4, "Peu actif (assis)"], [1.55, "Modéré (étudiant + muscu)"], [1.7, "Actif"], [1.85, "Très actif"]].map(([v, l]) => `<option value="${v}" ${+p.activity === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      ${f("protPerKg", "Protéines (g/kg)", p.protPerKg, "0.1")}${f("fatPerKg", "Lipides (g/kg)", p.fatPerKg, "0.1")}
      ${f("manualKcal", "Kcal manuelles (vide = auto)", p.manualKcal, "10")}${f("increment", "Cran de charge (kg)", p.increment, "0.5")}</div>
      <button style="margin-top:10px" data-act="saveProfile">Enregistrer</button>
      <p class="xs mut">Cibles actuelles : ${T.kcal} kcal · P ${T.p} g · G ${T.c} g · L ${T.f} g. Le poids utilisé est ta dernière pesée (${r1(T.weight)} kg).</p></div>
    ${typeof santeCardHTML === "function" ? santeCardHTML() : ""}
    ${typeof dayTypeCardHTML === "function" ? dayTypeCardHTML() : ""}
    <div class="card"><h2>Apparence</h2><div class="chips">${[["clair", "☀️ Clair"], ["sombre", "🌙 Sombre"], ["auto", "Auto (comme le Mac/iPhone)"]].map(([k, l]) => `<button class="chip ${themePref() === k ? "on" : ""}" data-act="setTheme" data-v="${k}">${l}</button>`).join("")}</div><div class="row between" style="margin-top:10px"><span class="sm">Inverser le sens de rotation à 2 doigts (3D)</span><button class="chip ${localStorage.getItem("muscu_inv3d") === "1" ? "on" : ""}" data-act="inv3d">${localStorage.getItem("muscu_inv3d") === "1" ? "Inversé" : "Normal"}</button></div></div>
    ${syncCardHTML()}
    ${typeof SP !== "undefined" && SP.clientId() ? `<div class="card"><h2>Spotify</h2>${SP.tok() ? `<p class="sm">Connecté ✓ (contrôle depuis l'onglet Séance)</p><button class="small sec" data-act="spLogout">Déconnecter</button>` : `<button class="small" style="background:#1db954" data-act="spLogin">Connecter Spotify</button>`}</div>` : ""}
    <div class="card"><h2>${typeof donButtonsHTML === "function" ? "Mes données" : "Données"}</h2><p class="xs mut">${Store.mode === "cloud" ? "Synchronisées en ligne entre ton iPhone et ton Mac." : "Stockées dans ce navigateur (mode aperçu)."} ${Store.ids("d-").length} jours · ${Store.ids("w-").length} séances · ${Object.keys(myFoods()).length} aliments perso.</p>
      ${typeof donButtonsHTML === "function" ? donButtonsHTML() : `<div class="row"><button class="sec" data-act="exportData">Copier une sauvegarde</button><button class="sec" data-act="importData">Restaurer</button></div>`}</div>
    <div class="card"><h2>Installer sur l'iPhone</h2><p class="sm">Dans Safari : ouvre cette page → bouton Partager → « Sur l'écran d'accueil ». L'app s'ouvre ensuite comme une vraie app.</p></div>`;
}

// ===== semaine en haut du journal (navigation passé / futur, à la manière de FitSelf) =====
const DAY_LETTERS = ["D", "L", "M", "M", "J", "V", "S"];
function weekStart(k) { const d = parseKey(k); const off = (d.getDay() + 6) % 7; return addDays(k, -off); }
function maxPlanDay() { return addDays(weekStart(todayKey()), 13); } // jusqu'à la fin de la semaine prochaine
function streakDays() {
  let k = todayKey(), n = 0; if (!(day(k).entries || []).length) k = addDays(k, -1);
  while (n < 400 && (day(k).entries || []).length) { n++; k = addDays(k, -1); } return n;
}
function weekStripHTML(k) {
  const ws = weekStart(k), today = todayKey(), T = targets();
  const cells = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(ws, i), es = day(d).entries || [], kc = es.length ? dayTotals(d).kcal : 0;
    const okRange = T.kcal && Math.abs(kc - T.kcal) <= T.kcal * 0.1;
    const dis = d > maxPlanDay();
    return `<button class="wd ${d === k ? "on" : ""} ${d === today ? "today" : ""} ${d > today ? "fut" : ""}" data-act="dayGo" data-v="${d}" ${dis ? "disabled" : ""}>
      <span class="xs">${DAY_LETTERS[parseKey(d).getDay()]}</span><b>${parseKey(d).getDate()}</b>
      <i>${es.length ? (d > today ? "○" : okRange ? "✓" : "•") : ""}</i></button>`;
  }).join("");
  const st = streakDays();
  const title = k === today ? "Aujourd'hui" : k === addDays(today, -1) ? "Hier" : k === addDays(today, 1) ? "Demain" : fmtDay(k);
  return `<div class="row between" style="margin-top:4px"><h2 style="margin:0;position:relative">${title}${k > today ? ' <span class="tag">prévu</span>' : ""}
      <input type="date" class="datepick" value="${k}" max="${maxPlanDay()}" data-act="dayPick" aria-label="Choisir un jour"></h2>
    <div class="row" style="gap:8px">${k !== today ? `<button class="chip" data-act="dayGo" data-v="${today}">Aujourd'hui</button>` : ""}<span class="b" title="Jours notés d'affilée">🔥 ${st}</span><button class="ghost small" data-act="weekSheet" title="Ma semaine">📊</button></div></div>
  <div class="week"><button class="ghost" data-act="dayNav" data-v="-7" aria-label="Semaine précédente">‹</button>${cells}<button class="ghost" data-act="dayNav" data-v="7" ${addDays(ws, 7) > maxPlanDay() ? "disabled" : ""} aria-label="Semaine suivante">›</button></div>`;
}
function weekSheet() {
  const T = targets(), today = todayKey(); const ks = []; let k = today;
  for (let i = 0; i < 60 && ks.length < 7; i++, k = addDays(k, -1)) if ((day(k).entries || []).length) ks.push(k);
  ks.reverse(); const tot = ks.map(x => dayTotals(x));
  const avg = f => tot.length ? tot.reduce((s, t) => s + t[f], 0) / tot.length : 0;
  const inT = tot.filter(t => Math.abs(t.kcal - T.kcal) <= T.kcal * 0.1).length; const mx = Math.max(T.kcal * 1.3, ...tot.map(t => t.kcal));
  return `<div class="row between"><h2>Ma semaine</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    ${!ks.length ? `<p class="mut">Aucun jour noté pour l'instant.</p>` : `<p class="sm mut">Moyenne des ${ks.length} derniers jours notés.</p>
    <div class="card"><div class="row between"><span>Calories</span><b>${r0(avg("kcal"))} / ${T.kcal} kcal</b></div>
    <div class="row between xs mut"><span>Protéines ${r0(avg("p"))}/${T.p} g</span><span>Glucides ${r0(avg("c"))}/${T.c} g</span><span>Lipides ${r0(avg("f"))}/${T.f} g</span></div>
    <p class="sm" style="margin-bottom:0"><b>${inT}/${ks.length}</b> jours dans l'objectif (±10 %)</p></div>
    <div class="card"><div style="display:flex;align-items:flex-end;gap:6px;height:140px;position:relative">
      <div style="position:absolute;left:0;right:0;bottom:${T.kcal / mx * 100}%;border-top:2px dashed var(--acc);opacity:.6"></div>
      ${ks.map((x, i) => `<div style="flex:1;text-align:center" data-act="dayGo" data-v="${x}"><div style="height:${tot[i].kcal / mx * 120}px;border-radius:6px 6px 0 0;background:${Math.abs(tot[i].kcal - T.kcal) <= T.kcal * 0.1 ? "var(--ok,#22c55e)" : "var(--chip)"}"></div><div class="xs mut">${DAY_LETTERS[parseKey(x).getDay()]}${parseKey(x).getDate()}</div></div>`).join("")}
    </div><p class="xs mut">Pointillés = ton objectif. Vert = à ±10 %. Touche une barre pour ouvrir le jour.</p></div>`}`;
}

function estimSheet() {
  const E = S.estim;
  return `<div class="row between"><h2>Journée oubliée</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    <p class="sm mut" style="margin-top:0">Tu n'as rien pesé ni noté aujourd'hui ? Mets ce que tu penses avoir mangé sur <b>toute la journée</b>. C'est marqué « estimation » dans ton journal. Pour repère, ton objectif est de ${targets().kcal} kcal.</p>
    <label class="sm">Calories de la journée<input type="number" inputmode="numeric" id="estK" value="${esc(E.kcal || "")}" placeholder="ex : 2500" style="font-size:22px"></label>
    <div class="chips" style="margin:8px 0">${[1500, 1800, 2000, 2200, 2500, 2800, 3000, 3500, 4000].map(v => `<button class="chip ${+E.kcal === v ? "on" : ""}" data-act="estimQuick" data-v="${v}">${v}</button>`).join("")}</div>
    <label class="sm">Dont protéines (g, optionnel)<input type="number" inputmode="numeric" id="estP" value="${esc(E.p || "")}" placeholder="laisser vide si tu ne sais pas"></label>
    <label class="sm">Description (optionnel)<input id="estN" value="${esc(E.name || "")}" placeholder="ex : journée chez mes parents, resto le soir"></label>
    <button style="width:100%;margin-top:14px" data-act="estimSave">Ajouter l'estimation de la journée</button>`;
}
