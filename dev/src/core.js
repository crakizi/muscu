// ===================== OUTILS =====================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const escv = v => (v == null || typeof v === "number" ? v : esc(v)); // valeur qui devrait être un nombre : écrite telle quelle si c'en est un (24/12, sauvegardes piégées)
const r0 = n => Math.round(n || 0);
const nq = v => v == null || !isFinite(v) ? "?" : r0(v); // valeur inconnue : « ? », jamais 0
const r1 = n => Math.round((n || 0) * 10) / 10;
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, "0");
const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => dateKey(new Date());
const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
const JOURS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fmtDay = k => { const d = parseKey(k); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
const fmtDur = ms => { const s = Math.max(0, Math.round(ms / 1000)); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)}` : `${m}:${pad(s % 60)}`; };
const NUTR_KEYS = ["kcal", "p", "c", "f", "fib", "sugar", "satfat", "salt"];
const FIB_GOAL = 30; // objectif de fibres, le même partout (Journal, Mes besoins, plan de repas) — à valider par Vuthy (avant : 25 g dans « Mes besoins »)

// ===================== PROFIL & OBJECTIFS =====================
// personne n'est connu d'avance (24/12) : âge, taille, poids vides (moyennes 30 ans, 170 cm, 70 kg dans les calculs)
const PROFILE_NEUTRAL = { sex: "", age: null, height: null, weight: null, activity: 1.55, goal: "maintien", protPerKg: 2.0, fatPerKg: 0.9, manualKcal: null, increment: 2.5 };
// comptes d'avant le 19/12 : l'objectif de départ était « recomposition », il ne change pas tout seul (profilnut.js)
const PROFILE_ANCIEN = Object.assign({}, PROFILE_NEUTRAL, { goal: "recomp" });
const GOALS = {
  maintien: { label: "Maintien", factor: 0, rate: [-0.15, 0.15] },
  recomp: { label: "Recomposition (un peu plus sec + muscle)", factor: -0.05, rate: [-0.3, 0.05] },
  masse: { label: "Prise de masse", factor: 0.08, rate: [0.15, 0.5] },
  seche: { label: "Sèche", factor: -0.2, rate: [-1.0, -0.4] }
};
const profile = () => Object.assign({}, typeof profileBase === "function" ? profileBase() : PROFILE_NEUTRAL, Store.get("profile", {})); // profileBase : profilnut.js
const day = k => Store.get("d-" + k, null) || { entries: [], acts: [] };
const saveDay = (k, d) => Store.set("d-" + k, d);

function latestWeight() {
  const ks = Store.ids("d-").map(x => x.slice(2)).sort();
  for (let i = ks.length - 1; i >= 0; i--) { const w = Store.get("d-" + ks[i]).weight; if (w) return w; }
  return profile().weight || 70;
}
function bmr(p, w) { return 10 * (w || 70) + 6.25 * (p.height || 170) - 5 * (p.age || 30) + (p.sex === "f" ? -161 : p.sex === "m" ? 5 : -78); } // sexe non précisé : entre les deux

// Série de poids lissée (tendance, moyenne mobile exponentielle)
function weightSeries(days = 120) {
  const out = []; let trend = null; const end = todayKey();
  for (let i = days; i >= 0; i--) {
    const k = addDays(end, -i); const w = Store.get("d-" + k)?.weight;
    if (w) trend = trend == null ? w : trend + 0.1 * (w - trend);
    if (trend != null) out.push({ k, w: w || null, t: trend });
  }
  return out;
}
function dayTotals(k) {
  const d = day(k); const t = {}; NUTR_KEYS.forEach(n => t[n] = 0); t.micro = {};
  (d.entries || []).forEach(e => {
    NUTR_KEYS.forEach(n => t[n] += e.n?.[n] || 0);
    Object.entries(e.micro || {}).forEach(([m, v]) => t.micro[m] = (t.micro[m] || 0) + (+v || 0));
  });
  t.actKcal = (d.acts || []).reduce((s, a) => s + (a.kcal || 0), 0);
  return t;
}
// Estimation adaptative de la dépense (comme d'autres applis) : apports réels vs évolution du poids
function adaptiveTDEE(endK) { // endK : dernier jour compté (défaut : hier) ; le bilan du lundi s'arrête au dimanche (nutrition.js)
  const end = endK || addDays(todayKey(), -1); const N = 28; const intake = []; const pts = [];
  for (let i = N - 1; i >= 0; i--) {
    const k = addDays(end, -i); const t = dayTotals(k); const d = Store.get("d-" + k);
    if (t.kcal >= 1200 && !(d && d.incomplete)) intake.push(t.kcal);
    if (d?.weight) pts.push([N - 1 - i, d.weight]);
  }
  if (intake.length < 10 || pts.length < 4 || pts[pts.length - 1][0] - pts[0][0] < 10) return { ok: false, days: intake.length, weighs: pts.length };
  const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0);
  const sxx = pts.reduce((s, p) => s + p[0] * p[0], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0);
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx); // kg/jour
  const avg = intake.reduce((a, b) => a + b, 0) / intake.length;
  return { ok: true, tdee: avg - slope * 7700, avgIntake: avg, slopeWeek: slope * 7, days: intake.length, weighs: pts.length };
}
function tDay(k) { return Object.assign(targets(), typeof dayTargets === "function" ? dayTargets(k || todayKey()) : {}); }
function targets() {
  const p = profile(); const w = latestWeight();
  const formula = bmr(p, w) * p.activity;
  const ad = adaptiveTDEE();
  let tdee = formula, source = "formule (Mifflin-St Jeor × activité)";
  if (ad.ok) { tdee = Math.min(formula * 1.25, Math.max(formula * 0.75, ad.tdee)); source = `adaptative : tes apports réels et l'évolution de ton poids sur ${ad.days} j`; }
  let kcal = tdee * (1 + GOALS[p.goal].factor);
  if (ad.ok && p.autoAdjust !== false && typeof weeklyAdjust === "function") { const A = weeklyAdjust(tdee, GOALS[p.goal].factor, ad, formula); kcal = A.kcal; source = A.source; } // objectif accepté au bilan du lundi (nutrition.js), jamais changé tout seul
  if (p.manualKcal) { kcal = +p.manualKcal; source = "valeur manuelle"; }
  const prot = p.protPerKg * w, fat = Math.max(p.fatPerKg * w, kcal * 0.2 / 9);
  const carb = Math.max(0, (kcal - prot * 4 - fat * 9) / 4);
  return { kcal: r0(kcal), p: r0(prot), f: r0(fat), c: r0(carb), fib: FIB_GOAL, tdee: r0(tdee), formula: r0(formula), adaptive: ad, source, weight: w };
}

// ===================== ALIMENTS =====================
const myFoods = () => Store.get("foods", { items: {} }).items || {};
function allFoods() { return [...Object.values(myFoods()), ...FOODS_BASE]; }
function scaleNutr(per100, g) { const o = {}; NUTR_KEYS.forEach(k => { if (per100[k] != null) o[k] = (+per100[k] || 0) * g / 100; }); return o; }
function searchFoods(q) {
  const norm = s => s.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const words = norm(q).split(/\s+/).filter(Boolean);
  const recents = recentFoods();
  if (!words.length) return recents.slice(0, 15);
  const seen = new Set(); const res = [];
  [...recents, ...allFoods()].forEach(f => {
    const key = f.name + "|" + (f.brand || ""); if (seen.has(key)) return;
    const hay = norm(f.name + " " + (f.brand || "") + " " + (f.barcode || ""));
    const hw = hay.split(/[^a-z0-9%]+/); if (words.every(w => hw.some(x => x.startsWith(w)))) { seen.add(key); res.push(f); }
  });
  return res.slice(0, 40);
}
// Numéro officiel de l'aliment (« ciq:13005 », « bls:F503100 ») : il suit la ligne du journal, les récents et les favoris (27/12).
// Le nom est seulement ce qu'on montre : deux pays peuvent avoir le même nom pour deux fiches, et un nom peut être corrigé.
const foodFid = f => f ? f.fid || (/^(ciq|usda|cofid|bls):/.test(f.id || "") ? f.id : "") : "";
// déjà vu ? même nom et même table ; sans numéro (ligne d'avant, produit, plat) : le nom suffit
function foodSeen(seen, f) {
  const k = f.name + "|" + (f.brand || ""), b = foodFid(f).split(":")[0], s = seen.get(k);
  if (s && (!b || s.has("") || s.has(b))) return true;
  if (s) s.add(b); else seen.set(k, new Set([b])); return false;
}
// Étiquette (allergènes) d'un produit scanné : elle suit la ligne du journal, les récents et les favoris (28/12).
// Sans la sienne (ligne d'avant, produit sorti du frigo) : celle du produit de « Mes aliments », même nom et même marque (sans marque : le nom). Une fiche de nos bases n'en a pas.
var _foodEt = { r: null, m: null };
function foodAl(f) {
  if (!f || !f.name) return {}; if (Array.isArray(f.allergens) && f.allergens.length) return { allergens: f.allergens }; if (foodFid(f)) return {};
  const r = myFoods();
  if (_foodEt.r !== r) { const m = new Map(), met = (k, t) => m.set(k, [...new Set([...(m.get(k) || []), ...t])]);
    Object.values(r).forEach(x => { if (!x || !x.name || !Array.isArray(x.allergens) || !x.allergens.length) return; met(x.name, x.allergens); if (x.brand) met(x.name + "|" + x.brand, x.allergens); }); _foodEt = { r, m }; }
  const t = _foodEt.m.get(f.brand ? f.name + "|" + f.brand : f.name); return t ? { allergens: t } : {};
}
function recentFoods() {
  const ks = Store.ids("d-").sort().reverse().slice(0, 21); const seen = new Map(); const out = [];
  ks.forEach(k => (Store.get(k).entries || []).slice().reverse().forEach(e => {
    if (!e.per100 || e.oilOf || e.suppOf || foodSeen(seen, { name: e.name, fid: e.fid })) return; // oilOf : huile de cuisson liée à un aliment (huile.js) ; suppOf : whey cochée (complements.js)
    out.push({ id: "r-" + (out.some(x => x.name === e.name) ? e.fid + "-" : "") + e.name, fid: e.fid || "", name: e.name, brand: e.brand, per100: e.per100, unit: e.unit, micro100: e.micro100, src: "récent", osrc: e.src || "", pm: e.pm, lastG: e.g, ...foodAl(e) }); // osrc : source de la fiche (« Source : … », aliments.js)
  }));
  return out;
}
function saveMyFood(f) {
  const doc = clone(Store.get("foods", { items: {} })); doc.items = doc.items || {};
  const id = f.barcode ? "bc" + f.barcode : (f.id && f.id.startsWith("m") ? f.id : "m" + uid());
  // fiche refaite sans étiquette (photo du produit, saisie) : celle qu'on connaît déjà est gardée, une nouvelle la remplace (28/12).
  // Même fiche (code-barres), ou même nom et même marque ; deux codes-barres différents = deux produits.
  const et = x => x && Array.isArray(x.allergens) && x.allergens.length ? x.allergens : [];
  const al = et(f).length ? et(f) : et(doc.items[id]).length ? et(doc.items[id]) : [...new Set(Object.values(doc.items).filter(x => x && x.name === f.name && (x.brand || "") === (f.brand || "") && !(x.barcode && f.barcode && x.barcode !== f.barcode)).flatMap(et))];
  doc.items[id] = Object.assign({}, f, { id, src: "perso" }, al.length ? { allergens: al } : {});
  Store.set("foods", doc); return doc.items[id];
}
function makeEntry(food, g, meal) {
  const micro = {};
  if (food.micro100) Object.entries(food.micro100).forEach(([m, v]) => micro[m] = (+v || 0) * g / 100);
  // huile de cuisson : grammes à une décimale (13,35 g → 13,4 g), sinon un favori recalculé perdrait 3 kcal ; les autres aliments : grammes entiers
  const dec = food.src === "huile" || food.gDec;
  const e = { id: uid(), meal, name: food.name, brand: food.brand || "", g: dec ? Math.round(g * 10) / 10 : r0(g), per100: food.per100, unit: food.unit || null, micro100: food.micro100 || null, n: scaleNutr(food.per100, g), micro, src: food.src || "", t: Date.now(), ...foodAl(food) };
  const fid = foodFid(food); if (fid) e.fid = fid;
  if (dec && food.src !== "huile") e.gDec = 1;
  return e;
}
function defaultMeal() { return ""; } // par défaut : ajouté à la journée, sans repas (comme demandé)
const mealLabel = m => m || "Sans repas";
const MEALS = ["Petit-déj", "Déjeuner", "Collation", "Dîner"];

// ===================== SÉANCES =====================
const program = () => { const d = Store.get("program", {}); return d.only ? Object.assign({}, clone(d.templates || {}), { "Séance libre": { warmup: false, ex: [] } }) : Object.assign({}, clone(PROGRAM_DEFAULT), d.templates || {}); };
const customEx = () => Store.get("program", {}).customEx || {};
const getEx = id => EX[id] || exNomme(customEx()[id]) || { id, name: id, cat: "Autre", prim: [], sec: [], focus: [] };
const repRangeBase = id => (Store.get("program", {}).ranges || {})[id] || [6, 8];
// bloc 2 (progs.js) : la séance du programme peut avoir sa fourchette, et « Progressif » la décale chaque semaine
const repRange = id => [].concat(typeof progRangeOf === "function" ? progRangeOf(id, repRangeBase(id)) : repRangeBase(id)).map(x => +x || 0); // toujours des nombres
// « Reps visées » d'un exercice (fiche, en séance ou hors séance) : gardée dans le programme synchronisé (program.ranges)
const REP_RANGES = [[6, 8], [6, 10], [8, 10], [8, 12], [10, 15], [12, 20]];
function setRange(exId, lo, hi) {
  lo = Math.round(+lo); hi = Math.round(+hi); if (!(lo >= 1 && hi > lo && hi <= 50)) return repRange(exId);
  if (typeof progUnwave === "function") [lo, hi] = progUnwave(lo, hi); // « Progressif » : la fourchette affichée est celle de la semaine
  const doc = clone(Store.get("program", {})); doc.ranges = Object.assign({}, doc.ranges, { [exId]: [lo, hi] });
  if (typeof progPatchLive === "function") progPatchLive(doc, "reps", exId, [lo, hi]); // et la séance du programme si elle a sa fourchette
  Store.set("program", doc); return [lo, hi];
}
function workouts() { return Store.ids("w-").map(k => Object.assign({ _id: k }, Store.get(k))).sort((a, b) => b.start - a.start); }
const liveWorkout = () => workouts().find(w => w.live);
// série de travail : pas l'échauffement, et des reps, une durée ou une distance (types de mesure, measure.js, 30/11)
const workSets = e => (e.sets || []).filter(isWorkSet);
const e1rm = s => { const v = mRecView(s); return v ? v.w * (1 + v.r / 30) : 0; }; // Epley ; « 6+3+2 », partielles, négatives : measure.js (types de série, 18/12)
// « Dernière fois » : n'importe quelle séance (défaut) ou la même routine (réglage Profil → Séance, idée d'une autre appli « Précédent »)
const lastScope = () => profile().lastScope === "routine" ? "routine" : "any";
const routineOf = w => lastScope() === "routine" && w ? wSes(w) : undefined;
// séance du programme faite ce jour-là : son nom, même si on a donné un autre nom à la séance après coup (« Modifier », modifseance.js)
const wSes = w => (w ? w.ses || w.name : undefined);
function exerciseHistory(exId, excludeId, routine, forStats) {
  const out = [], ws = e => (forStats && typeof statSets === "function" ? statSets(e) : workSets(e)); /* forStats : records / courbes (échauffement dans les stats, bloc 2) */
  const same = hjSame(exId); // le même exercice sur deux lignes : un seul historique (exreunis.js)
  workouts().forEach(w => { if (w._id === excludeId || (routine && wSes(w) !== routine)) return; hjIn(w, exId, same).forEach(e => { if (ws(e).length) out.push({ date: w.start, sets: ws(e), wid: w._id }); }); });
  return out; // plus récent d'abord
}
// Historique d'un exercice (point 4, décidé avec Vuthy le 29/11) : record (meilleure série au 1RM estimé), courbe du 1RM
// estimé de chaque séance, et chaque séance avec ▲ ＝ ▼ par rapport à la fois d'avant (verdict de la séance fantôme).
// Même calcul dans l'app iPhone : mobile/src/data/history.ts.
// l'échauffement ne compte pas dans ▲ ＝ ▼ (comme le résumé de la séance fantôme), même avec « Échauffement dans les stats »
function histVerdict(cur, prev, mt) {
  cur = cur.filter(s => !s.wu); prev = prev.filter(s => !s.wu);
  const n = Math.min(cur.length, prev.length); if (!n) return null; let up = 0, dn = 0;
  for (let j = 0; j < n; j++) { const c = ghostCmp(cur[j], prev[j], mt); if (c > 0) up++; else if (c < 0) dn++; }
  return up > dn ? 1 : dn > up ? -1 : 0;
}
// types de mesure (30/11) : record et courbe au « score » de la série (1RM estimé, force avec le poids du corps, reps, temps, km) ;
// une ligne par séance, même si l'exercice y revient deux fois (hcMerge, exhist.js)
function exHistInfo(exId, excludeId) {
  const h = hcMerge(exerciseHistory(exId, excludeId, undefined, true)), mt = mtOf(exId), bw = bwNow(), sc = s => setScore(s, mt, bw); let best = null;
  h.forEach(x => x.sets.forEach(s => { const v = sc(s); /* à score égal (0 kg) : le plus de reps, comme Progrès (03/12) */
    if (!best || v > best.rm || (v === best.rm && (+s.r || 0) > (+best.r || 0))) best = Object.assign({}, s, { rm: v, date: x.date }); }));
  return { mt, best, rows: h.map((x, k) => ({ date: x.date, wid: x.wid, sets: x.sets, g: h[k + 1] ? histVerdict(x.sets, h[k + 1].sets, mt) : null })),
    pts: h.slice().reverse().map(x => ({ date: x.date, rm: Math.max(...x.sets.map(sc)) })) };
}
// records battus par séance (badge « N records » des séances, tuile Records de l'Accueil). Bloc 3, livraison B (03/12) :
// mêmes lignes que l'écran Records (recordLog, progres.js : charge max, reps max, volume max… ; une ligne par record) ; la 1re fois ne compte pas
function workoutRecords() {
  const done = workouts().filter(w => !w.live), out = {};
  done.forEach(w => { out[w._id] = 0; });
  pgLog(done).ev.forEach(e => { out[e.wid] = (out[e.wid] || 0) + 1; });
  return out;
}
const fmtDurH = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)}` : `${m} min`; };
const fmtKg = n => String(Math.round((+n || 0) * 100) / 100).replace(".", ",");
// courbe de la fiche exercice (bloc 3, livraison C) : temps réel en abscisse, un point par séance (pts = [{ date, v }], hcCurve,
// exhist.js) ; dessinée en SVG (pas de Chart.js dans la feuille) ; en bas, la 1re et la dernière date
function rmCurveSVG(pts, label, unit) {
  if (!pts.length) return "";
  const W = 320, H = 110, P = 8, t0 = pts[0].date, t1 = pts[pts.length - 1].date, lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v));
  const x = p => t1 > t0 ? P + (p.date - t0) / (t1 - t0) * (W - 2 * P) : W / 2, y = p => hi > lo ? H - P - (p.v - lo) / (hi - lo) * (H - 2 * P) : H / 2;
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p).toFixed(1)} ${y(p).toFixed(1)}`).join(" "), last = pts[pts.length - 1];
  // bas de la courbe : en jours si tout tient dans le même mois (« 2 nov. … 29 nov. »), sinon en mois (« mai 2026 »)
  const a = new Date(t0), z = new Date(t1), same = a.getFullYear() === z.getFullYear() && a.getMonth() === z.getMonth();
  const mo = dt => same ? `${dt.getDate()} ${MOIS[dt.getMonth()]}` : `${MOIS[dt.getMonth()]} ${dt.getFullYear()}`;
  const dots = pts.length <= 40 ? pts.slice(0, -1).map(p => `<circle cx="${x(p).toFixed(1)}" cy="${y(p).toFixed(1)}" r="2.6" fill="var(--accent)"/>`).join("") : "";
  return `<svg class="rmcurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)} : de ${esc(unit(lo))} à ${esc(unit(hi))}, ${pts.length} séance${pts.length > 1 ? "s" : ""}"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${dots}<circle cx="${x(last).toFixed(1)}" cy="${y(last).toFixed(1)}" r="4" fill="var(--accent)"/></svg>
    <div class="row between xs mut"><span>${mo(a)}</span><span>${t1 > t0 ? mo(z) : ""}</span></div>`;
}
// onglet « Historique » de la fiche exercice (web), même contenu que la fiche de l'app iPhone (historique.tsx).
// Bloc 3, livraison C (maquette corrigée du 03/12, réponses de Vuthy) : 1. courbe (période 1M · 3M · 1A · Tout, mesure 1RM estimé ·
// Charge max · Volume, valeur de la dernière séance et évolution) ; 2. records personnels (remplacent l'ancienne carte « Record ») ;
// 3. meilleure charge par nombre de reps ; 4. les 2 dernières séances (▲ ＝ ▼), puis « Toutes les séances › ». Calculs : exhist.js.
// S.hc = les choix de la fiche ouverte (remis à zéro à chaque ouverture) ; actions hcPer, hcMet, hcInfo, hcAll (program.js)
const HC_PER_SAID = { "1M": "1 mois", "3M": "3 mois", "1A": "1 an", Tout: "tout l'historique" };
function exHistHTML(exId, excludeId) {
  const H = exHistInfo(exId, excludeId);
  if (!H.rows.length) return `<p class="mut sm" style="margin:16px 0">Pas encore de séance pour cet exercice : ton historique commencera après ta première série.</p>`;
  const mt = H.mt, now = Date.now(), bw = bwNow(), day = t => { const s = fmtDay(dateKey(new Date(t))); return s[0].toUpperCase() + s.slice(1) + (new Date(t).getFullYear() !== new Date().getFullYear() ? " " + new Date(t).getFullYear() : ""); };
  if (!S.hc || S.hc.id !== exId) S.hc = { id: exId, per: hcDefaultPer(H.rows, now), met: "rm", all: false, info: false };
  S.hc.ex = excludeId;
  const st = S.hc, mets = hcMetrics(mt), met = mets.includes(st.met) ? st.met : "rm", label = hcMetLabel(met, mt);
  const k = hcCurve(H.rows, mt, bw, met, st.per, now), dl = hcDeltaText(k.delta, mt, met);
  const dcol = k.delta > 0 ? "var(--fn-up)" : k.delta < 0 ? "var(--fn-down)" : "var(--mut)";
  const chip = (act, v, txt, on, said) => `<button class="chip ${on ? "on" : ""}" data-act="${act}" data-v="${v}" aria-pressed="${on}"${said ? ` aria-label="${esc(said)}"` : ""}>${esc(txt)}</button>`;
  const inPer = H.rows.some(x => !HC_PER[st.per] || x.date >= now - HC_PER[st.per] * 864e5);
  const curve = k.pts.length ? rmCurveSVG(k.pts, label, v => hcValText(v, mt, met))
    : `<p class="sm mut hcnone">${inPer ? "Rien à tracer pour cette mesure sur cette période." : `Pas de séance sur ${st.per === "1A" ? "la dernière année" : st.per === "1M" ? "le dernier mois" : "les 3 derniers mois"} : choisis « Tout ».`}</p>`;
  const row = (l, v, n) => `<div class="hcrow"><span class="hcl">${l}</span><span class="hcv">${esc(v)}</span><span class="hcn">${esc(n || "")}</span></div>`;
  const prs = hcPRs(H.rows, mt, bw, now), reps = hcRepBest(H.rows, mt);
  const ses = st.all ? H.rows : H.rows.slice(0, 2);
  return `${hcHasCurve(H.rows, mt, bw) ? `<div class="hcbox hccurve">
      <div class="hctop"><div class="hcnow"><button class="hcinfo" data-act="hcInfo" aria-expanded="${!!st.info}" aria-label="${esc(label)} : explication">${esc(label)} <span aria-hidden="true">ⓘ</span></button>
        <div class="hcbig">${k.cur != null ? `<b>${esc(hcValText(k.cur, mt, met))}</b>${dl ? ` <span class="hcdelta" style="color:${dcol}">${esc(dl)}</span>` : ""}` : ""}</div></div>
        <div class="chips hcpers" role="group" aria-label="Période">${HC_PERS.map(p => chip("hcPer", p, p, p === st.per, `${p}, ${HC_PER_SAID[p]}`)).join("")}</div></div>
      ${st.info ? `<p class="xs mut hcinfotx">${esc(hcInfoText(met, mt))}</p>` : ""}
      ${mets.length > 1 ? `<div class="chips hcmets" role="group" aria-label="Mesure de la courbe">${mets.map(m => chip("hcMet", m, hcMetLabel(m, mt), m === met)).join("")}</div>` : ""}
      ${curve}</div>` : ""}
    ${prs.length ? `<div class="hcbox hcprs"><h3>Records personnels</h3>${prs.map(p => row(esc(p.label), p.val, p.note)).join("")}</div>` : ""}
    ${reps.length ? `<div class="hcbox hcreps"><h3>Meilleure charge par nombre de reps</h3><p class="xs mut hcsub">La plus lourde pour ce nombre de reps ou plus.</p>${reps.map(x => row(`${mReps(x.n)}${x.one ? ` <span class="hcone">(vrai 1RM)</span>` : ""}`, x.val, x.isNew ? "nouveau" : "")).join("")}</div>` : ""}
    <div class="hcbox hcses"><h3>Séances</h3>${ses.map(x => `<div class="entry hrow"><span class="sm">${day(x.date)}</span><span class="sm">${x.sets.map(s => esc(fmtShort(s, mt))).join(" · ")} ${ghostBadge(x.g)}</span></div>`).join("")}
      ${!st.all && H.rows.length > 2 ? `<button class="ghost hlink pglink" data-act="hcAll">Toutes les séances (${H.rows.length}) ›</button>` : ""}</div>`;
}
// note d'exercice qui revient à la séance suivante (manque chez d'autres applis, analyse du 28/11)
function lastNote(exId, excludeId) { const same = hjSame(exId); for (const w of workouts()) { if (w._id === excludeId) continue; const e = hjIn(w, exId, same).find(x => x.note); if (e) return e.note; } return ""; }
function suggestion(exId, excludeId, routine) {
  const mt = mtOf(exId), rr = repRange(exId); if (mt === "wr") return cdSug(exId, excludeId, rr); // en kilos : les règles du conseil de charge (charge.js)
  // reps seules, lesté, assisté, durée, distance (30/11) : règles de measure.js ; « mt » dit à sugPill quelles phrases écrire
  const h = exerciseHistory(exId, excludeId, routine), s = sugM(mt, h.length ? h[0].sets : null, rr, incOf(exId) || 2.5); return Object.assign(s, { mt, up: s.kind === "up", text: sugPillM(s, mt).goal });
}
// Charge conseillée, option B (décidée avec Vuthy le 29/11) : le même conseil, dit en une pastille courte ; « ? » = la raison
// en une phrase. Mêmes textes dans l'app iPhone : mobile/src/data/sug.ts.
function sugPill(s) {
  if (s.mt && s.mt !== "wr") return sugPillM(s, s.mt);
  const kg = n => (typeof uW === "function" && uW() === "lb" ? uWTxt(n) : `${fmtKg(n)} kg`) /* livres : unites.js */, at = s.top > 0 ? `à ${kg(s.top)}` : "au poids du corps", same = s.top > 0 ? kg(s.top) : "la même charge";
  if (s.kind === "up") return { up: true, goal: `▲ Objectif ${kg(s.w)} × ${s.lo}+`, why: `Toutes tes séries ${at} ont atteint ${s.hi} reps : ${s.n > 1 ? `on monte de ${s.pct} %` : "on monte d'un cran"} et on repart à ${s.lo}.` };
  if (s.kind === "under") return { up: false, goal: s.top > 0 ? `Objectif ${kg(s.top)} × ${s.lo}-${s.hi}` : `Objectif ${s.lo}-${s.hi} reps`, why: `En dessous de ${s.lo} reps la dernière fois : on garde ${same} et on vise ${s.lo} à ${s.hi} reps.` };
  if (s.kind === "keep") return { up: false, goal: s.top > 0 ? `Objectif ${kg(s.top)} × ${s.hi}` : `Objectif ${s.hi} reps`, why: `On garde ${same} et on fait +1 rep par série, jusqu'à ${s.hi} reps partout.` };
  // conseil de charge du 31/12 (charge.js) : baisser, reprendre après une pause, d'abord les reps, choix du jour
  if (s.kind === "down") return { up: false, goal: `Objectif ${kg(s.w)} × ${s.lo}-${s.hi}`, why: `Aucune série n'a atteint ${s.lo} reps la dernière fois : on baisse un peu et on vise ${s.lo} à ${s.hi} reps.` };
  if (s.kind === "back") return { up: false, goal: `Objectif ${kg(s.w)} × ${s.lo}-${s.hi}`, why: "Tu reprends après une pause : on repart plus léger, puis on remonte." };
  if (s.kind === "old") return { up: false, goal: `Objectif ${kg(s.w)} × ${s.lo}-${s.hi}`, why: "Pas refait ici depuis longtemps : on part de ce que tu soulèves en ce moment." };
  if (s.kind === "more") return { up: false, goal: s.top > 0 ? `Objectif ${kg(s.top)} × ${s.to}` : `Objectif ${s.to} reps`, why: `D'abord les reps, puis la charge : on monte quand toutes tes séries font ${s.to} reps.` };
  if (s.kind === "less") return { up: false, goal: `Objectif ${kg(s.w)} × ${s.r}`, why: "Tu as changé l'objectif aujourd'hui, pour mieux progresser ensuite." };
  // semaine légère, ou « Séance légère » aujourd'hui (legere.js) : mêmes kilos (ou 40 % en moins), sans forcer
  if (s.kind === "light") return { up: false, goal: s.w > 0 ? `Léger : ${kg(s.w)} × ${s.lo}` : `Léger : ${s.lo} reps`, why: s.kg ? "Séance légère : 40 % de kilos en moins, pour récupérer. Garde 3 reps en réserve." : "Séance légère : les mêmes kilos, moins de séries. Garde 3 reps en réserve." };
  // remplaçant jamais fait, même mouvement avec un autre matériel : le poids de départ estimé, tant qu'aucune série n'est notée (Vuthy, 10/12)
  if (s.start > 0) return { up: false, goal: `Départ : environ ${kg(s.start)} × ${s.lo}-${s.hi}`, why: "Première fois : poids estimé d'après l'exercice remplacé. Change-le pour garder 1 à 2 reps en réserve." };
  return { up: false, goal: `Trouve une charge pour ${s.lo}-${s.hi} reps`, why: "Première fois : choisis une charge qui te laisse 1 à 2 reps en réserve." };
}
function stalled(exId) {
  const h = hcMerge(exerciseHistory(exId)); if (h.length < 4) return false; /* 4 séances, pas 4 lignes : deux lignes du même exercice le même jour comptent une fois */ const mt = mtOf(exId), bw = bwNow();
  const best = h.map(x => Math.max(...x.sets.map(s => setScore(s, mt, bw))));
  return Math.max(best[0], best[1], best[2]) <= best[3] * 1.005;
}
// étirements et cardio du catalogue (30/11) : ne comptent ni dans le volume ni dans la récupération musculaire
const noMuscleLoad = x => !!x && (x.kind === "etirement" || x.kind === "cardio");
// volume par groupe de muscles d'une liste de séances (muscle principal = 1 série, secondaire = ½) ; sert aussi à « Cette semaine » (progres.js)
function volumeOf(ws) {
  const vol = {}; VOLUME_GROUPS.forEach(g => vol[g] = 0);
  ws.forEach(w => {
    (w.ex || []).forEach(e => {
      const n = (typeof statSets === "function" ? statSets(e) : workSets(e)).length; if (!n) return; const x = getEx(e.id); if (noMuscleLoad(x)) return;
      const prim = new Set(x.prim.map(m => MUSCLES[m]?.[1]).filter(Boolean));
      const sec = new Set(x.sec.map(m => MUSCLES[m]?.[1]).filter(g => g && !prim.has(g)));
      prim.forEach(g => vol[g] += n); sec.forEach(g => vol[g] += n * 0.5);
    });
  });
  return vol;
}
function weeklyVolume(daysBack = 7) {
  const since = Date.now() - daysBack * 864e5;
  return volumeOf(workouts().filter(w => !(w.start < since)));
}

// ===================== IA (Claude via la page) =====================
async function shrinkImage(file, max = 1280) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const sc = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return await new Promise(res => c.toBlob(res, "image/jpeg", 0.85));
}
const MICRO_KEYS_TXT = "calcium (mg), iron (mg), magnesium (mg), potassium (mg), zinc (mg), vitC (mg), vitD (µg), vitB12 (µg), folate (µg), vitA (µg)";
const ITEM_SCHEMA = `{"items":[{"name":"nom en français","grams":nombre,"per100":{"kcal":n,"p":protéines g,"c":glucides g,"f":lipides g,"fib":fibres g,"sugar":sucres g,"satfat":AG saturés g,"salt":sel g},"micro100":{${MICRO_KEYS_TXT.split(", ").map(x => '"' + x.split(" ")[0] + '":n').join(",")}},"confidence":"haute|moyenne|basse"}],"note":"remarque courte en français ou vide"}`;
async function aiMealText(text) {
  return aiJSON(`Tu es un nutritionniste.${iaPays() ? ` Pays de la personne : ${iaPays()}.` : ""} Décompose ce qu'elle a mangé en aliments, estime les grammes (si ce n'est pas précisé, prends une portion réaliste pour ${iaPersonne()}) et donne les valeurs nutritionnelles POUR 100 g de chaque aliment tel que consommé (cuit si cuit). Valeurs réalistes type tables CIQUAL, BEDCA ou USDA.
Repas : """${iaBloc(text)}"""
Réponds UNIQUEMENT en JSON : ${ITEM_SCHEMA}`);
}
async function aiMealPhoto(blob, note) {
  return aiJSON(`Tu es un nutritionniste expert en estimation visuelle des portions. Identifie chaque aliment de la photo, estime son poids en grammes (utilise assiette, couverts, emballages comme échelle), et donne les valeurs POUR 100 g de chaque aliment tel que présenté (huile de cuisson comprise si visible). Contexte : ${iaPersonne()}${iaPays() ? `, pays : ${iaPays()}` : ""}.${note ? " Précision de l'utilisateur : " + iaBloc(note, 600) : ""}
Réponds UNIQUEMENT en JSON : ${ITEM_SCHEMA}`, [blob]);
}
async function aiLabel(blob) {
  return aiJSON(`Lis l'étiquette nutritionnelle de ce produit alimentaire (dans la langue du pays, souvent français ou espagnol). Donne les valeurs POUR 100 g (ou 100 ml) exactement comme écrites ("valor energético" en kcal, "grasas", "saturadas", "hidratos de carbono", "azúcares", "fibra", "proteínas", "sal"). Si une valeur n'est pas écrite, mets null. Lis aussi le nom, la marque et les chiffres du code-barres s'ils sont visibles, et la portion conseillée en g si indiquée.
Réponds UNIQUEMENT en JSON : {"name":"","brand":"","barcode":"chiffres ou vide","servingG":nombre ou null,"per100":{"kcal":n,"p":n,"c":n,"f":n,"fib":n,"sugar":n,"satfat":n,"salt":n}}`, [blob]);
}
async function aiBarcodeDigits(blob) {
  return aiJSON(`Lis les chiffres imprimés sous le code-barres (EAN-13 ou EAN-8) sur cette photo. Réponds UNIQUEMENT en JSON : {"barcode":"chiffres ou vide"}`, [blob], "quick");
}
