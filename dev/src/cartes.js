// ===================== CARTES À PARTAGER ET FIN DE SÉANCE : LES RÈGLES (24/12/2026) =====================
// Quelles cartes proposer (Record, Étape, Séance), ce qu'elles disent, et ce que montre l'écran « Bien joué ! ». Que des calculs : aucun
// dessin (cartedessin.js), aucun écran (finvue.js), rien n'est écrit dans les séances.
// Mêmes règles dans l'app iPhone : mobile/src/data/cartes.ts (cas communs : cartes.cases.json, tests : testcartes.py et cartes.test.ts).
//  · Record : une vraie série (jamais le 1RM estimé), avec les mêmes records que Progrès (recordKinds, measure.js), comparés aux séances d'AVANT ;
//    tous les temps d'abord, sinon « meilleur de l'année » ; puis charge, moins d'aide, reps, durée, distance, volume ;
//  · Étape : 1re, 5e, 10e, 25e, 50e, 100e séance, puis toutes les 50 ;
//  · Surprise (éteinte, option sur) : prend la place de l'étape quand la séance dépasse pour la 1re fois le poids d'un nouvel objet ;
//  · Séance : toujours (dès qu'il y a une série). Jamais « 0 record », jamais « moins bien », jamais le poids du corps, la salle, les
//    calories, les notes ni les douleurs sur une carte.
// Données (crData, finvue.js ; pont iPhone : finData) : { name, day, now, lb, durMs, n, first, max, week, next: { name, rest }, ex: [{ id, name, mt, sets, all, year }] }
// max = le plus gros total d'une séance d'avant (kg). all / year = meilleures séries d'avant par type (crBests), depuis toujours et sur 12 mois.
const crN = v => { const x = +v; return isFinite(x) ? x : 0; };
const crNum = v => String(Math.round(v * 100) / 100).replace(".", ",");
const crBig = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
const crOrd = n => (n === 1 ? "1re" : `${n}e`);
const crPl = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const CR_LB = 0.45359237;
// charge affichée : même règle que unites.js (UNI.show)
const crShow = (kg, lb) => { if (!lb) return Math.round(kg * 100) / 100; const x = kg / CR_LB; return Math.abs(x * 100 - Math.round(x * 100)) < 1e-6 ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10; };
const crVol = (kg, lb) => Math.round(lb ? kg / CR_LB : kg);

// total d'une séance. L'aide d'un exercice assisté n'est PAS du poids soulevé (corrigé le 24/12) ; lesté : seulement le poids ajouté.
// Utilisé par la page d'une séance (mfNums) et par les cartes : toujours les mêmes nombres.
const crSetVol = (s, mt) => (mt === "assist" ? 0 : crN(s.w) * crN(s.r));
function crTotals(ex) {
  const o = { sets: 0, ex: 0, vol: 0, reps: 0, sec: 0, km: 0 }, seen = {};
  (ex || []).forEach(e => { const L = e.sets || []; if (!L.length) return; if (!seen[e.id]) { seen[e.id] = 1; o.ex++; }
    L.forEach(s => { o.sets++; o.vol += crSetVol(s, e.mt); o.reps += crN(s.r); o.sec += crN(s.sec); o.km += crN(s.km); }); });
  return o;
}

// ---------- records ----------
// meilleures séries par type (comme bestsOf, records-live.ts) ; d = date de la séance
function crBests(sets, since) {
  const b = { n: 0, charge: null, reps: null, volume: null, aid: null, time: null, dist: null };
  const cp = s => { const o = { w: crN(s.w), r: crN(s.r), d: s.d == null ? null : s.d }; if (crN(s.sec) > 0) o.sec = crN(s.sec); if (crN(s.km) > 0) o.km = crN(s.km); return o; };
  (sets || []).forEach(s0 => {
    const s = mRecView(s0); if (!s || (since != null && !(crN(s.d) >= since))) return; const w = crN(s.w), r = crN(s.r), sec = crN(s.sec), km = crN(s.km);
    if (r > 0) { b.n++;
      if (!b.charge || w > b.charge.w || (w === b.charge.w && r > b.charge.r)) b.charge = cp(s);
      if (!b.reps || r > b.reps.r || (r === b.reps.r && w > b.reps.w)) b.reps = cp(s);
      if (!b.volume || w * r > b.volume.w * b.volume.r) b.volume = cp(s);
      if (!b.aid || w < b.aid.w) b.aid = cp(s); }
    if (sec > 0 && (!b.time || sec > crN(b.time.sec))) b.time = cp(s);
    if (km > 0 && (!b.dist || km > crN(b.dist.km))) b.dist = cp(s);
  });
  return b;
}
const crPrior = b => (!b || (!b.n && !b.time && !b.dist) ? null : { nR: b.n, maxW: b.charge ? b.charge.w : 0, maxR: b.reps ? b.reps.r : 0, maxVol: b.volume ? b.volume.w * b.volume.r : 0,
  minAid: b.aid ? b.aid.w : null, maxSec: b.time ? crN(b.time.sec) : 0, maxKm: b.dist ? crN(b.dist.km) : 0 });
const CR_ORDER = ["charge", "aid", "reps", "time", "dist", "volume"]; // ordre d'importance sur la carte
const crCmp = { charge: (a, b) => a.w - b.w || a.r - b.r, aid: (a, b) => b.w - a.w || a.r - b.r, reps: (a, b, mt) => a.r - b.r || (mt === "assist" ? b.w - a.w : a.w - b.w),
  volume: (a, b) => a.w * a.r - b.w * b.r || a.w - b.w, time: (a, b) => crN(a.sec) - crN(b.sec), dist: (a, b) => crN(a.km) - crN(b.km) };
// records de la séance : par exercice, la meilleure série de chaque type ; une même série n'a qu'une ligne (comme Progrès)
function crRecords(d) {
  const by = {}, ids = [], out = []; let at = 0;
  (d.ex || []).forEach(e => { let g = by[e.id]; if (!g) { g = by[e.id] = { e, L: [] }; ids.push(e.id); } (e.sets || []).forEach(s => { g.L.push({ s, i: at++ }); }); });
  ids.forEach((id, pos) => {
    const { e, L } = by[id], mt = e.mt || "wr", took = [], types = [];
    [["gold", e.all], ["silver", e.year]].forEach(([medal, B]) => {
      const P = crPrior(B); if (!P) return;
      ["charge", "aid", "reps", "volume", "time", "dist"].forEach(T => {
        if (types.includes(T)) return; let pick = null, kind = null;
        L.forEach(x => { const v = mRecView(x.s), k = recordKinds(x.s, P, mt).find(q => (q === "one" ? "charge" : q) === T); if (!k) return;
          const c = { w: crN(v.w), r: crN(v.r), sec: crN(v.sec), km: crN(v.km), i: x.i }; if (!pick || crCmp[T](c, pick, mt) > 0) { pick = c; kind = k; } });
        if (!pick) return; types.push(T); if (took.includes(pick.i)) return; took.push(pick.i);
        const after = { w: pick.w, r: pick.r, d: null }; if (pick.sec > 0) after.sec = pick.sec; if (pick.km > 0) after.km = pick.km;
        out.push({ ex: id, name: e.name, kind, label: recordLabel(kind, after), medal, before: B[T] || null, after, mt, i: pick.i, pos });
      });
    });
  });
  const rk = r => (r.medal === "gold" ? 0 : 100) + CR_ORDER.indexOf(r.kind === "one" ? "charge" : r.kind);
  return out.sort((a, b) => rk(a) - rk(b) || a.pos - b.pos);
}

// ---------- textes d'un record ----------
const crTime = sec => { const s = Math.round(crN(sec)), t = fmtSec(s); return s < 60 ? { big: String(s), unit: s > 1 ? "secondes" : "seconde" } : { big: t, unit: s < 3600 ? "minutes" : "heures" }; };
// la vraie série, en deux morceaux : le grand chiffre et ce qui va dessous
function crSerie(s, mt, lb) {
  const U = lb ? "lb" : "kg", w = crN(s.w), r = crN(s.r), W = crNum(crShow(w, lb));
  if (mt === "time" && crN(s.sec) > 0) return crTime(s.sec);
  if (mt === "dist" && crN(s.km) > 0) return { big: crNum(s.km), unit: "km" };
  if (mt === "assist") return w > 0 ? { big: W, unit: `${U} d’aide × ${r}` } : { big: String(r), unit: `rep${r > 1 ? "s" : ""} sans aide` };
  if (mt === "r" || !(w > 0)) return { big: String(r), unit: r > 1 ? "reps" : "rep" };
  return { big: (mt === "lest" ? "+" : "") + W, unit: `${U} × ${r}` };
}
// la même série sur une ligne : « 30 kg × 8 », « 2:00 », « aide 25 kg × 8 »
function crSerieTxt(s, mt, lb) {
  if (mt === "time" && crN(s.sec) > 0) return fmtSec(s.sec);
  if (mt === "assist" && crN(s.w) > 0) return `aide ${crNum(crShow(s.w, lb))} ${lb ? "lb" : "kg"} × ${crN(s.r)}`;
  const x = crSerie(s, mt, lb); return `${x.big} ${x.unit}`;
}
// l'écart, calculé sur les nombres affichés (195 lb − 190 lb = 5 lb)
function crGap(r, lb) {
  const a = r.after, b = r.before, U = lb ? "lb" : "kg"; if (!b) return null; const k = r.kind === "one" ? "charge" : r.kind;
  if (k === "charge") return { v: crNum(crShow(a.w, lb) - crShow(b.w, lb)), u: U, s: "+" };
  if (k === "aid") return { v: crNum(crShow(b.w, lb) - crShow(a.w, lb)), u: `${U} d’aide en moins`, s: "" };
  if (k === "reps") return { v: String(a.r - b.r), u: a.r - b.r > 1 ? "reps" : "rep", s: "+" };
  if (k === "volume") return { v: crBig(crVol(a.w * a.r, lb) - crVol(b.w * b.r, lb)), u: `${U} de volume`, s: "+" };
  if (k === "time") { const x = crN(a.sec) - crN(b.sec); return { v: x < 60 ? String(Math.round(x)) : fmtSec(x), u: x < 60 ? "s" : x < 3600 ? "min" : "h", s: "+" }; }
  return { v: crNum(crN(a.km) - crN(b.km)), u: "km", s: "+" };
}
const crGapTxt = (r, lb) => { const g = crGap(r, lb); return g ? `${g.s}${g.v} ${g.u}` : ""; };
const CR_LAB = { charge: "Charge max", one: "Charge max", aid: "Moins d’aide", reps: "Reps max", volume: "Volume max", time: "Durée max", dist: "Distance max" };
const crTop = r => (r.medal === "gold" ? "Nouveau record" : "Meilleur de l’année");

// ---------- cartes ----------
// { k, top, star, gold, big, unit, segs, name, l1, l2, old } : segs = un trait par série ('r' record, 'o' autre) ou par séance ; null = disque plein
function crRecCard(r, o, lb) {
  const c = { k: "record", top: crTop(r), star: true, gold: r.medal === "gold", segs: null, name: r.name, l1: "", l2: "", old: "" }, g = crGap(r, lb), lab = r.kind === "aid" && !(r.after.w > 0) ? "Sans aide" : CR_LAB[r.kind];
  const load = r.mt !== "time" && r.mt !== "dist" && r.mt !== "r" && (r.after.w > 0 || (r.before && r.before.w > 0));
  if (o.hide && load && g) { // charges cachées : on garde le progrès, rien d'autre
    const u = r.kind === "aid" ? `${lb ? "lb" : "kg"} d’aide` : r.kind === "volume" ? g.u : `${g.u} de mieux`;
    return Object.assign(c, { big: (r.kind === "aid" ? "−" : "+") + g.v, unit: u, l1: lab });
  }
  const S0 = crSerie(r.after, r.mt, lb);
  return Object.assign(c, S0, { l1: r.kind === "aid" ? `${r.after.w > 0 ? "" : "Sans aide · "}${crGapTxt(r, lb)}` : [lab, crGapTxt(r, lb)].filter(Boolean).join(" · "), old: r.before ? `Avant : ${crSerieTxt(r.before, r.mt, lb)}` : "" });
}
// durée écrite seulement si elle est plausible (5 min à 4 h) : une séance oubliée n'imprime pas « 309 h »
const crDur = ms => { const m = Math.round(crN(ms) / 60000); return m < 5 || m > 240 ? "" : m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`; };
// le total : kilos (ou livres) ; sans charge, les répétitions ; tout en durée, le temps d'effort ; sinon la distance
function crTotal(T, lb) {
  if (T.vol > 0) return { v: crBig(crVol(T.vol, lb)), u: lb ? "lb soulevées" : "kg soulevés", load: true };
  if (T.reps > 0) return { v: crBig(T.reps), u: T.reps > 1 ? "répétitions" : "répétition" };
  if (T.sec > 0) return T.sec < 60 ? { v: `${Math.round(T.sec)} s`, u: "d’effort" } : { v: T.sec < 3600 ? `${Math.round(T.sec / 60)} min` : `${Math.floor(T.sec / 3600)} h ${String(Math.floor(T.sec % 3600 / 60)).padStart(2, "0")}`, u: "d’effort" };
  return T.km > 0 ? { v: crNum(T.km), u: "km" } : null;
}
const crStep = n => [1, 5, 10, 25].includes(n) || (n > 0 && n % 50 === 0);
const CR_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function crStepCard(d, T) {
  const n = d.n, c = { k: "etape", top: "", star: false, gold: false, big: crOrd(n), unit: "séance", segs: n > 200 ? "o" : "o".repeat(n), l2: "", old: "" };
  if (n === 1) return Object.assign(c, { name: "C’est parti !", l1: [crDur(d.durMs), crPl(T.sets, "série")].filter(Boolean).join(" · ") });
  const f = new Date(d.first), y = f.getFullYear() !== new Date(d.now).getFullYear() ? ` ${f.getFullYear()}` : "";
  return Object.assign(c, { name: `Déjà ${n} séances`, l1: d.first ? `depuis ${CR_MOIS[f.getMonth()]}${y}` : "" });
}
function crSesCard(d, T, recs, o) {
  const gold = recs.filter(r => r.medal === "gold").map(r => r.i), tot = crTotal(T, d.lb);
  return { k: "seance", top: "Séance terminée", star: false, gold: false, big: String(T.sets), unit: T.sets > 1 ? "séries" : "série", segs: Array.from({ length: T.sets }, (_, i) => (gold.includes(i) ? "r" : "o")).join(""),
    name: d.name || "Séance", l1: [crDur(d.durMs), crPl(T.ex, "exercice")].filter(Boolean).join(" · "), l2: tot && !(o.hide && tot.load) ? `${tot.v} ${tot.u}` : "", old: "" };
}
// Surprise : la 1re séance qui dépasse le poids d'un nouvel objet (jamais deux fois le même). Éteinte (o.sur) tant que Vuthy n'a pas dit oui.
// Poids moyens d'adultes, relevés le 24/12/2026 : piano à queue de concert 480 kg (fiche du fabricant), vache Holstein 680, girafe mâle 1 190,
// hippopotame mâle 1 480 à 1 550, éléphant d'Afrique mâle 6 000, tyrannosaure environ 7 000 (estimation).
const CR_OBJ = [["piano", 480, "un piano à queue"], ["vache", 680, "une vache"], ["girafe", 1190, "une girafe"], ["hippo", 1500, "un hippopotame"], ["elephant", 6000, "un éléphant"], ["trex", 7000, "un tyrannosaure"]];
function crSurCard(d, T) {
  if (!(d.n > 1) || d.max == null) return null; const x = CR_OBJ.filter(o => T.vol >= o[1] && crN(d.max) < o[1]).pop(); if (!x) return null;
  return { k: "surprise", top: "Aujourd’hui, j’ai soulevé", star: false, gold: false, big: crBig(crVol(T.vol, d.lb)), unit: d.lb ? "lb" : "kg", segs: null, name: `le poids d’${x[2]}`, l1: "", l2: "", old: "", obj: x[0] };
}
// chiffres de la séance sur toutes les cartes, pour n'importe quel modèle ; déjà sans charge si la personne les cache
function crFigs(d, T, o) {
  const dur = crDur(d.durMs), tot = crTotal(T, d.lb), L = [{ v: String(T.sets), u: T.sets > 1 ? "séries" : "série" }, { v: String(T.ex), u: T.ex > 1 ? "exercices" : "exercice" }];
  if (dur) L.unshift({ v: dur, u: "durée" }); if (tot && !(o.hide && tot.load)) L.push({ v: tot.v, u: tot.u }); return L;
}
// les cartes proposées, la plus belle devant ; aucune série = aucune carte
function crCards(d, o) {
  o = o || {}; const T = crTotals(d.ex); if (!T.sets) return []; const R = crRecords(d), out = [];
  if (R.length) out.push(crRecCard(R[0], o, d.lb));
  const su = o.sur && !o.hide ? crSurCard(d, T) : null; // son total est une charge : jamais si les charges sont cachées
  if (su) out.push(su); else if (crStep(d.n)) out.push(crStepCard(d, T));
  out.push(crSesCard(d, T, R, o));
  const figs = crFigs(d, T, o), day = d.day || ""; return out.map(c => ({ ...c, day, figs }));
}

// ---------- écran « Bien joué ! » ----------
const CR_JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
function crNext(d) {
  const x = d.next; if (!x || !x.name) return ""; const k = +x.rest;
  if (x.rest == null || !(k > 0)) return `Prochaine séance : ${x.name}`;
  const t = new Date(d.now); t.setDate(t.getDate() + k); return `Prochaine séance : ${x.name}, ${k === 1 ? "demain" : k > 6 ? `dans ${k} jours` : CR_JOURS[t.getDay()]}`;
}
function crFin(d) {
  const T = crTotals(d.ex), R = crRecords(d), r = R[0], out = { sup: [d.name || "Séance", d.day].filter(Boolean).join(" · "), empty: !T.sets, hero: null, figs: [], more: "", next: crNext(d), recs: R };
  if (!T.sets) return out;
  if (r) { const c = crRecCard(r, {}, d.lb); out.hero = { card: c, t: c.top, name: c.name, sub: r.kind === "aid" ? c.l1 : [crGapTxt(r, d.lb), CR_LAB[r.kind].toLowerCase()].filter(Boolean).join(" · ") }; }
  else { const c = crSesCard(d, T, R, {}); out.hero = { card: c, t: c.top, name: c.name, sub: crStep(d.n) ? (d.n === 1 ? "Ta 1re séance. C’est parti !" : `Déjà ${d.n} séances`) : d.week > 0 ? `${crOrd(d.week)} séance cette semaine` : "" }; }
  const dur = crDur(d.durMs), tot = crTotal(T, d.lb), ser = { v: String(T.sets), u: T.sets > 1 ? "séries" : "série" }, exo = { v: String(T.ex), u: T.ex > 1 ? "exercices" : "exercice" };
  if (dur) out.figs.push({ v: dur, u: "durée" }); // sans durée plausible : séries (avec un record) et exercices
  if (r) out.figs.push(ser); if (!r || !dur) out.figs.push(exo);
  if (tot) out.figs.push({ v: tot.v, u: tot.u });
  const rest = R.slice(1), g = rest.filter(x => x.medal === "gold").length, s = rest.length - g;
  out.more = [g ? (r.medal === "gold" ? `${g} autre${g > 1 ? "s" : ""} record${g > 1 ? "s" : ""}` : crPl(g, "record")) : "", s ? `${s} meilleur${s > 1 ? "s" : ""} de l’année` : ""].filter(Boolean).join(" · ");
  return out;
}
