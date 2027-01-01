// ===================== BLOC 2 · LIVRAISON B (01/12) : Programmes — catalogue, Mes programmes, fiche, Modifier, réglages avancés =====================
// Décidé avec Vuthy (30/11-01/12, maquettes mes-programmes-2 option 1 SANS favoris, programmes écran 4 SANS graphique du cycle,
// personnaliser-programme, series-reps, reglages-experts écran 1). Règles pures : progrules.js.
// Données (document « program » du Store, rien de supprimé ni renommé) :
//   - templates (+ only) = les séances du programme ACTIF, comme avant : tout le reste de l'app (séance, question de fin, refus,
//     exercices perso, générateur) continue de lire / écrire ici ;
//   - progs = { id: { name, src: "perso" | "cat", cat, days, sessions, adv, added, used, actAt, removed } } : la liste « Mes programmes » ;
//   - active = id du programme actif ; migr2 = copie de templates / only au moment où la liste est créée (rien ne se perd).
// Tant que Vuthy ne touche à rien, la liste n'est pas écrite : « Mon programme » (création active) est calculé depuis templates.
// Par séance, en plus de ex et warmup : sets { exId: n } (comme le générateur), reps { exId: [lo, hi] }, rest { exId: s },
// plan { exId: [{ r: [lo, hi], t: "n" | "w" | "d" }] } (série par série). Les séances déjà faites ne bougent jamais (elles ont leur copie).

// ---------- catalogue (écrit par nous sur des structures connues ; liste à valider par Vuthy) ----------
// Sources : volume ~10-20 séries dures / muscle / semaine (Schoenfeld 2017, Pelland 2024), chaque muscle 2×/semaine (Schoenfeld 2016),
// repos 2-3 min sur les gros exercices (Schoenfeld 2016), fourchettes 6-15 reps proches de l'échec (Schoenfeld 2021).
// [id, séries, reps basses, reps hautes, repos en s]
const PROG_CAT = [
  { id: "fb3", name: "Full Body · 3 jours", days: 3, level: "débutant", vol: "Volume modéré", min: 50, goal: "Prise de muscle", place: "Salle",
    desc: "Tout le corps à chaque séance, A et B en alternance", sessions: [
      ["Full Body A", [["squat", 3, 6, 8, 150], ["bench_press", 3, 6, 8, 150], ["row_neutral_close", 3, 8, 10, 120], ["shoulder_press", 2, 8, 10, 105], ["seated_leg_curl", 2, 10, 12, 105], ["cable_crunch", 2, 10, 15, 60]]],
      ["Full Body B", [["rdl", 3, 6, 8, 150], ["incline_press_machine", 3, 8, 10, 120], ["lat_pulldown_pron", 3, 8, 10, 120], ["leg_press", 2, 10, 12, 120], ["lat_raise_cable", 2, 12, 15, 60], ["hammer_rope", 2, 10, 12, 60]]]] },
  { id: "hb4", name: "Haut / Bas · 4 jours", days: 4, level: "intermédiaire", vol: "Chaque muscle 2×/semaine", min: 55, goal: "Prise de muscle", place: "Salle",
    desc: "Haut du corps, puis bas du corps, deux fois par semaine", sessions: [
      ["Haut A", [["bench_press", 3, 6, 8, 150], ["row_neutral_close", 3, 8, 10, 120], ["shoulder_press", 2, 8, 10, 105], ["lat_pulldown_pron", 2, 8, 10, 105], ["tri_oh_cable", 2, 10, 12, 75], ["bayesian_curl", 2, 10, 12, 75]]],
      ["Bas A", [["squat", 3, 6, 8, 150], ["rdl", 3, 8, 10, 150], ["leg_ext", 2, 10, 12, 90], ["seated_leg_curl", 2, 10, 12, 90], ["calf_standing", 3, 10, 15, 75], ["cable_crunch", 2, 10, 15, 60]]],
      ["Haut B", [["incline_press_machine", 3, 8, 10, 120], ["pull_up", 3, 6, 10, 150], ["db_row", 2, 8, 12, 105], ["lat_raise_cable", 3, 12, 15, 60], ["tri_push_rope", 2, 10, 12, 75], ["incline_db_curl", 2, 10, 12, 75]]],
      ["Bas B", [["leg_press", 3, 10, 12, 120], ["hip_thrust", 3, 8, 10, 120], ["bulgarian", 2, 8, 10, 105], ["lying_leg_curl", 2, 10, 12, 90], ["calf_seated", 3, 12, 15, 60], ["back_ext", 2, 10, 15, 75]]]] },
  { id: "ppl6", name: "Push / Pull / Legs · 6 jours", days: 6, level: "avancé", vol: "Volume élevé", min: 70, goal: "Prise de muscle", place: "Salle",
    desc: "Poussée, tirage, jambes, deux fois par semaine", sessions: [
      ["Push", [["bench_press", 4, 6, 8, 150], ["db_incline_press", 3, 8, 10, 120], ["shoulder_press", 3, 8, 10, 120], ["lat_raise_cable", 4, 12, 15, 60], ["tri_oh_cable", 3, 10, 12, 75], ["tri_push_rope", 2, 12, 15, 60]]],
      ["Pull", [["pull_up", 4, 6, 10, 150], ["row_neutral_close", 3, 8, 10, 120], ["row_pron_wide", 3, 10, 12, 105], ["face_pull", 3, 12, 15, 60], ["bayesian_curl", 3, 10, 12, 75], ["hammer_rope", 2, 10, 12, 60]]],
      ["Legs", [["squat", 4, 6, 8, 150], ["rdl", 3, 8, 10, 150], ["leg_press", 3, 10, 12, 120], ["seated_leg_curl", 3, 10, 12, 90], ["calf_standing", 4, 10, 15, 75], ["cable_crunch", 3, 10, 15, 60]]]] },
  { id: "fb2", name: "Full Body · 2 jours", days: 2, level: "débutant", vol: "Peu de temps", min: 45, goal: "Prise de muscle", place: "Salle",
    desc: "Deux séances machines, pour commencer ou quand le temps manque", sessions: [
      ["Full Body A", [["leg_press", 3, 8, 10, 120], ["chest_press", 3, 8, 10, 120], ["lat_pulldown_pron", 3, 8, 10, 120], ["seated_leg_curl", 2, 10, 12, 90], ["lat_raise_db", 2, 12, 15, 60]]],
      ["Full Body B", [["hack_squat", 3, 8, 10, 120], ["row_neutral_close", 3, 8, 10, 120], ["incline_press_machine", 3, 8, 10, 120], ["hip_thrust", 2, 8, 12, 105], ["cable_crunch", 2, 10, 15, 60]]]] }
];
function progCatSessions(c) {
  const o = {}; c.sessions.forEach(([n, L]) => { o[n] = { warmup: true, ex: L.map(x => x[0]), sets: Object.fromEntries(L.map(x => [x[0], x[1]])), reps: Object.fromEntries(L.map(x => [x[0], [x[2], x[3]]])), rest: Object.fromEntries(L.map(x => [x[0], x[4]])) }; });
  return o;
}
// ---------- les noms à l'écran (01/01/2027) ----------
// Un nom écrit par l'app (catalogue, générateur, séances de départ) se traduit ; un nom tapé par la personne, importé ou reçu d'un ami reste comme
// écrit (motVu, recipes.js). Affichage seulement : les données, les calculs, les champs à remplir et ce qui part ailleurs gardent le nom exact.
// Limite : « Jambes » tapé à la main est aussi un nom de l'app, il est traduit. Un nouveau nom écrit par l'app : l'ajouter ici (contrôlé par i18n_test.py --seances).
const SEA_APP = ["Séance", "Séance libre"], PROG_APP = ["Mon programme", "Nouveau programme"];
function seaApp(n) { if (!seaApp.n) seaApp.n = new Set([...SEA_APP, ...Object.keys(PROGRAM_DEFAULT), ...PROG_CAT.flatMap(c => c.sessions.map(x => x[0])), ...Object.values(SPLITS).flatMap(L => L.map(x => x[0]))]); return seaApp.n.has(n) || /^Séance [A-Z]$/.test(n); }
function progApp(n) { return PROG_APP.includes(n) || PROG_CAT.some(c => c.name === n) || /^Fait pour moi · \d+ j$/.test(n); }
const seaVu = n => { const x = String(n == null ? "" : n); return seaApp(x) ? x : motVu(x); };
const progVu = n => { const x = String(n == null ? "" : n), i = x.search(/(?: \(ma version\))+$/), b = i > 0 ? x.slice(0, i) : x; return (progApp(b) ? b : motVu(b)) + x.slice(b.length); };
// dans une phrase traduite par t(), qui ne traduit pas ce qu'on y met : le nom de l'app est traduit avant
const seaDans = n => (seaApp(n) ? t(n) : motVu(n));
const progCat = id => PROG_CAT.find(c => c.id === id) || null;

// ---------- lecture ----------
// rir : éteint au départ (décision du 10/12, rappelée le 29/12). Les vieux programmes ont recopié « rir: true » sans que personne l'ait choisi :
// cette ancienne clé n'est plus lue. Seule « rirOn » compte, écrite quand la personne l'allume elle-même (réglages avancés, « Aujourd'hui »).
const PROG_ADV0 = { rir: false, deload: false, every: 6, wave: "fixe", warm: true, fixed: false, fdays: {} };
const progDocR = () => Store.get("program", {}) || {};
const progActiveId = () => progDocR().active || "mine";
function progCur() { const P = program(); const o = {}; Object.keys(P).forEach(n => { if (n !== "Séance libre") o[n] = P[n]; }); return o; } // séances du programme actif
function progMineVirtual() {
  const w = workouts().find(x => !x.live);
  return { name: "Mon programme", src: "perso", sessions: progCur(), adv: {}, used: w ? w.start : null, virtual: true };
}
function progRecords() { const d = progDocR(); return d.progs ? d.progs : { mine: progMineVirtual() }; }
// un programme : sa fiche (le programme actif lit ses séances dans templates ; un id « cat:xx » = programme du catalogue pas encore ajouté)
function progRec(id) {
  if (/^cat:/.test(id)) { const c = progCat(id.slice(4)); return c ? { id, name: c.name, src: "cat", cat: c.id, days: c.days, sessions: progCatSessions(c), adv: {}, catalog: true } : null; }
  const R = progRecords()[id]; if (!R) return null;
  return Object.assign({}, R, { id, sessions: id === progActiveId() ? progCur() : R.sessions || {}, adv: Object.assign({}, PROG_ADV0, R.adv || {}) });
}
const progFixedOn = A => !!(A && A.fixed && Object.values(A.fdays || {}).some(L => L && L.length));
const progAdv = () => { const d = progDocR(), R = (d.progs || {})[d.active || "mine"]; const A = Object.assign({}, PROG_ADV0, (R && R.adv) || {}); A.rir = A.rirOn === true || xpOn("xRir"); return A; };
// semaine du programme (seulement s'il a été activé dans l'app : « Mon programme » d'avant n'a pas de numéro)
function progWeekNow() { const d = progDocR(), R = (d.progs || {})[d.active || "mine"]; return R && R.actAt ? prWeek(R.actAt, todayKey()) : null; }
function progMuscles(tpl) {
  const SH = { Pectoraux: "pecs", Biceps: "biceps", Triceps: "triceps", Quadriceps: "quadris", Ischios: "ischios", Fessiers: "fessiers", Mollets: "mollets", Abdos: "abdos", Trapèzes: "trapèzes", Lombaires: "lombaires", Adducteurs: "adducteurs", "Avant-bras": "avant-bras" };
  const out = []; (tpl.ex || []).forEach(id => (getEx(id).prim || []).forEach(m => { const g = (MUSCLES[m] || [])[1] || ""; const s = SH[g] || (/^Épaules/.test(g) ? "épaules" : /^Dos/.test(g) ? "dos" : g.toLowerCase()); if (s && !out.includes(s)) out.push(s); }));
  return out.slice(0, 3).join(", ");
}
// séries prévues d'un exercice du modèle : plan série par série, sinon le nombre réglé, sinon celui de la dernière fois, sinon 3
// (le même nombre partout : séance, séries pas cochées, Modifier le programme, durée estimée, décharge)
function planSets(t, id) {
  if (t && t.plan && t.plan[id]) return t.plan[id].filter(z => z.t !== "w").length;
  if (t && t.sets && +t.sets[id] > 0) return +t.sets[id];
  const lw = typeof liveWorkout === "function" ? liveWorkout() : null, h = exerciseHistory(id, lw && lw._id)[0];
  return (h && h.sets.length) || 3;
}
// durée estimée d'une séance : séries × (repos + 40 s d'effort) + 1 min par exercice (installation) + 5 min d'échauffement s'il est
// prévu, arrondie à 5 min (la même sur la fiche du catalogue, dans Séance et sur l'Accueil ; remplacée par tes vraies durées dès que tu as fait la séance)
function progEstMin(tpl) {
  const s = (tpl.ex || []).reduce((t, id) => t + planSets(tpl, id) * (((tpl.rest && tpl.rest[id]) || (typeof restDefault === "function" ? restDefault(id) : 120)) + 40) + 60, 0);
  return s ? Math.max(10, Math.round((s + (tpl.warmup === false ? 0 : 300)) / 300) * 5) : null;
}
// durée d'un programme du catalogue (fiche, cartes) : la moyenne de ses séances, comme dans Séance
function progCatMin(c) { const m = Object.values(progCatSessions(c)).map(progEstMin).filter(Boolean); return m.length ? Math.round(m.reduce((a, b) => a + b, 0) / m.length / 5) * 5 : c.min; }
// nom d'une séance aujourd'hui (une séance renommée dans « Modifier le programme » garde son historique et sa place dans l'ordre)
function progSesName(R, n) { const m = (R && R.renamed) || {}; let k = 0; while (m[n] && k++ < 10) n = m[n]; return n; }
// prochaine séance : jours fixes (séance du jour, sinon repos jusqu'à la prochaine) ou dans l'ordre (après la dernière faite)
function progNext() {
  const S_ = progCur(), names = Object.keys(S_).filter(n => (S_[n].ex || []).length); if (!names.length) return null;
  const A = progAdv(), R_ = (progDocR().progs || {})[progActiveId()], lastN = wSes(workouts().find(w => !w.live && names.includes(progSesName(R_, wSes(w))))), lastName = lastN && progSesName(R_, lastN); let name, rest = null;
  if (progFixedOn(A)) {
    const wd = (new Date().getDay() + 6) % 7, doneToday = workouts().some(w => !w.live && dateKey(new Date(w.start)) === todayKey() && names.includes(progSesName((progDocR().progs || {})[progActiveId()], wSes(w))));
    let f = prFixed(A.fdays, names, wd);
    if (f.today && doneToday) { const g = prFixed(A.fdays, names, (wd + 1) % 7); f = { today: null, next: g.next, inDays: g.inDays == null ? null : g.inDays + 1 }; } // séance du jour déjà faite
    if (!f.next) name = prNext(names, lastName);
    else { name = f.next; if (!f.today) rest = f.inDays; }
  } else { name = prNext(names, lastName); progSkips().forEach(s => { if (progSesName(R_, s.name) === name) name = prNext(names, name); }); } // « Passer » (Accueil)
  return { name, ex: S_[name].ex.length, min: progSesMin(name), rest };
}
// durée habituelle d'une séance (min) : la moyenne de tes 5 dernières (sans les pauses), sinon l'estimation du modèle ; null si inconnue
function progSesMin(name) {
  const ws = workouts().filter(w => !w.live && !w.light && wSes(w) === name && w.end > w.start && sxDurMs(w, w.end) < 4 * 36e5).slice(0, 5).map(w => sxDurMs(w, w.end)); // sans les pauses
  const t = progCur()[name] || program()[name];
  return ws.length ? Math.max(5, Math.round(ws.reduce((a, b) => a + b, 0) / ws.length / 3e5) * 5) : t && (t.ex || []).length ? progEstMin(t) : null;
}
// « Passer » (séance ratée de l'Accueil, 04/12, spec accueil-c-revue §7) : doc.skips = [{ prog, name, at }] dans le document program.
// Un « Passer » reste en vigueur tant qu'aucune séance de ce programme n'est commencée après lui (la date de début, comme l'ordre de
// progNext : une séance plus ancienne notée après coup ne l'annule pas) ; mode « dans l'ordre » seulement ; « ma version » garde ceux
// de l'original (alias) ; changer de programme ou passer en jours fixes les efface. Anciennes données (sans skips, ou abîmées) : rien.
function progSkips() {
  const d = progDocR(), L = Array.isArray(d.skips) ? d.skips : []; if (!L.length || progFixedOn(progAdv())) return [];
  const id = progActiveId(), R = (d.progs || {})[id], ids = [id].concat((R && R.alias) || []), names = Object.keys(progCur());
  const last = workouts().filter(w => !w.live && names.includes(progSesName(R, wSes(w)))).reduce((t, w) => Math.max(t, w.start || 0), 0);
  return L.filter(x => x && ids.includes(x.prog) && typeof x.name === "string" && +x.at > last).sort((a, b) => a.at - b.at);
}
// écrire le document program seulement avec la dernière version : pas pendant une synchro, ni avant la 1re synchro de ce lancement
// (sinon la copie de cet appareil écraserait un programme modifié ailleurs, la copie locale gagne à l'envoi)
// écrire le programme (« Passer », « Annuler ») : refusé seulement pendant la 1re synchro du lancement, en ligne (sinon la copie de cet appareil,
// qui gagne à l'envoi, écraserait un programme modifié ailleurs) ; hors ligne ou synchro en échec : on écrit, comme « Modifier » (relecture 2,
// 05/12 : salle en sous-sol) ; pendant une synchro suivante : on écrit et le programme repart à la fin (l'envoi en cours effacerait sa marque).
// Seulement là où la synchro a une 1re fois (lastSync : app en ligne) ; la version claude.ai n'en a pas.
function progSyncOk() {
  if (typeof Store === "undefined") return true;
  const off = (typeof navigator !== "undefined" && navigator.onLine === false) || !!Store.syncErr;
  if (Store.mode === "cloud" && "lastSync" in Store && !Store.lastSync && !off) { toast("Synchro en cours, réessaie dans un instant"); return false; }
  if (Store.syncing) progResyncLater();
  return true;
}
function progResyncLater() {
  if (progResyncLater.t) return;
  progResyncLater.t = setInterval(() => { if (Store.syncing) return; clearInterval(progResyncLater.t); progResyncLater.t = null; const d = Store.get("program"); if (d) Store.set("program", d); }, 300);
}
// passe la prochaine séance → { name: séance passée, next: nouvelle prochaine } ; null si rien à passer (séance en cours, jours fixes, une seule séance)
function progSkipNext() {
  if (liveWorkout() || progFixedOn(progAdv())) return null;
  const S_ = progCur(), nx = progNext(); if (!nx || Object.keys(S_).filter(n => (S_[n].ex || []).length).length < 2) return null;
  if (!progSyncOk()) return null; const keep = progSkips(), id = progActiveId();
  progWrite(doc => { doc.skips = keep.concat([{ prog: id, name: nx.name, at: Date.now() }]); });
  const n2 = progNext(); return { name: nx.name, next: n2 ? n2.name : null };
}
// annule le dernier « Passer » encore en vigueur → true / false (rien d'écrit pendant une séance en cours)
function progUnskip() {
  if (liveWorkout()) return false; const L = progSkips(); if (!L.length || !progSyncOk()) return false;
  progWrite(doc => { doc.skips = L.slice(0, -1); }); return true;
}
// le dernier « Passer » encore en vigueur → { name, at } (ms) ou null
function progSkipInfo() { const L = progSkips(), x = L[L.length - 1]; return x ? { name: progSesName((progDocR().progs || {})[progActiveId()], x.name), at: +x.at } : null; }
// résumé pour l'onglet Séance (web et app iPhone, par le pont)
function progInfo() {
  const id = progActiveId(), R = progRec(id) || progMineVirtual(), S_ = progCur(), nx = progNext(), wk = progWeekNow();
  return { id, name: R.name, days: R.days || Object.keys(S_).length, week: wk, deload: !!(wk && R.adv && R.adv.deload && prDeloadWeek(wk, R.adv.every)) && (Store.get("deload", {}) || {}).offW !== weekStartKey(todayKey()), // finie plus tôt : plus annoncée
    next: nx, sessions: Object.keys(S_).map(n => ({ name: n, n: (S_[n].ex || []).length })) };
}

// ---------- écriture ----------
// crée la liste « Mes programmes » à la première action (copie de sécurité de templates / only dans migr2)
function progMaterialize(doc) {
  if (doc.progs) return doc;
  doc.migr2 = { at: Date.now(), templates: clone(doc.templates || {}), only: !!doc.only };
  const w = workouts().find(x => !x.live);
  doc.progs = { mine: { name: "Mon programme", src: "perso", sessions: progCur(), adv: {}, added: Date.now(), used: w ? w.start : null } };
  doc.active = doc.active || "mine"; return doc;
}
// une copie du catalogue modifiée devient une création : nouvelle clé « p_… » (le programme actif suit)
function progToPerso(doc, id) {
  const R = doc.progs[id]; if (!R || R.src !== "cat") return id;
  const nid = "p_" + Date.now().toString(36) + Math.floor(Math.random() * 1e3); R.from = R.cat; R.src = "perso"; delete R.cat; R.alias = (R.alias || []).concat([id]); /* les séances faites avant gardent l'ancienne clé */
  doc.progs[nid] = R; delete doc.progs[id]; if ((doc.active || "mine") === id) doc.active = nid; return nid;
}
function progWrite(fn) { const doc = progMaterialize(clone(progDocR())); const r = fn(doc); Store.set("program", doc); return r; }
// séances du programme actif → sa fiche (avant d'en activer un autre)
function progStash(doc) { const a = doc.active || "mine"; if (doc.progs[a]) doc.progs[a].sessions = clone(progCur()); }
function progActivate(id) {
  if (liveWorkout()) { toast("Termine d'abord ta séance en cours"); return false; }
  if (/^cat:/.test(id)) id = progAddCat(id.slice(4));
  const before = (progRec(progActiveId()) || {}).name;
  progWrite(doc => {
    const R = doc.progs[id]; if (!R || doc.active === id) { if (R) R.removed = false; return; }
    progStash(doc); doc.templates = progClean(clone(R.sessions || {}), doc.banned || []); if (R.src === "cat" && typeof painSwaps === "function") painSwaps(doc.templates, true); /* douleurs (09/12, § 4.7) */ doc.only = true; doc.active = id; R.actAt = todayKey(); R.removed = false; delete doc.skips; /* « Passer » : seulement pour le programme où on l'a fait */
  });
  const now = (progRec(id) || {}).name;
  if (before && before !== now) toast(`Remplace ${before} dans Séance · ta progression est gardée`);
  return id;
}
// séances d'un programme qu'on active : un exercice écarté (« Pas envie ») est remplacé comme dans les autres programmes,
// un exercice perso supprimé est retiré ; ses réglages suivent le remplaçant
function progClean(sessions, banned) {
  Object.keys(sessions).forEach(n => { const t = sessions[n]; if (!t || !t.ex) return;
    t.ex.slice().forEach(id => {
      const gone = !!(customEx()[id] && customEx()[id].deleted), ban = banned.includes(id); if (!gone && !ban) return;
      const r = ban && !gone ? replacementsFor(id, t.ex)[0] : null, j = t.ex.indexOf(id);
      if (r && !t.ex.includes(r)) { t.ex[j] = r; tplCarry(t, id, r); } else { t.ex.splice(j, 1); ["sets", "reps", "rest", "plan", "ss"].forEach(q => { if (t[q]) delete t[q][id]; }); }
    });
    if (t.ss) { const m = sxTplSS(t); if (Object.keys(m).length) t.ss = m; else delete t.ss; } });
  return sessions;
}
// ajouter un programme du catalogue à « Mes programmes » (sans doublon : la copie non modifiée revient si elle a été retirée)
function progAddCat(catId) {
  const c = progCat(catId); if (!c) return null;
  return progWrite(doc => {
    const k = Object.keys(doc.progs).find(x => doc.progs[x].src === "cat" && doc.progs[x].cat === catId);
    if (k) { doc.progs[k].removed = false; return k; }
    let id = "cat_" + catId, n = 2; while (doc.progs[id]) id = `cat_${catId}_${n++}`; /* jamais par-dessus une autre fiche */ doc.progs[id] = { name: c.name, src: "cat", cat: catId, days: c.days, sessions: progCatSessions(c), adv: {}, added: Date.now(), used: null }; return id;
  });
}
// programme du catalogue : sa copie non modifiée dans Mes programmes si elle existe, sinon la fiche du catalogue
function progCatEntry(catId) { const P = progDocR().progs || {}; return Object.keys(P).find(k => P[k].src === "cat" && P[k].cat === catId && !P[k].removed) || "cat:" + catId; }
function progRemove(id) { if (id === progActiveId()) return false; progWrite(doc => { if (doc.progs[id]) doc.progs[id].removed = true; }); return true; }
function progUnremove(id) { progWrite(doc => { if (doc.progs[id]) doc.progs[id].removed = false; }); }
function progDelete(id) { if (id === progActiveId()) return false; progWrite(doc => { delete doc.progs[id]; }); return true; }
// nouvelle création (vide ou générée) ; active = la rendre active tout de suite
function progCreate(name, sessions, activate) {
  const id = "p_" + Date.now().toString(36);
  progWrite(doc => { doc.progs[id] = { name, src: "perso", days: Object.keys(sessions).length, sessions: clone(sessions), adv: {}, added: Date.now(), used: null }; });
  if (activate) progActivate(id); return id;
}
// enregistrer « Modifier le programme » : un programme du catalogue modifié devient « ma version » (l'original reste au catalogue)
function progSaveEdit(D) {
  const sessions = {}; D.order.forEach(n => { sessions[n] = D.sessions[n]; });
  let id = D.id; const fromCat = /^cat:/.test(id), catId = fromCat ? id.slice(4) : null;
  const R0 = fromCat ? null : progRec(id);
  const noWarm = a => { const o = Object.assign({}, a); delete o.warm; return o; };
  const changed = fromCat || JSON.stringify({ s: R0.sessions, o: Object.keys(R0.sessions), n: R0.name, d: R0.days || Object.keys(R0.sessions).length, a: noWarm(R0.adv) }) !== JSON.stringify({ s: sessions, o: D.order, n: D.name, d: D.days, a: noWarm(D.adv) });
  if (!changed) return id;
  const toPerso = fromCat || (R0 && R0.src === "cat");
  const name = toPerso && D.name === (fromCat ? progCat(id.slice(4)).name : R0.name) ? `${D.name} (ma version)` : D.name;
  return progWrite(doc => {
    if (fromCat) { id = "p_" + Date.now().toString(36); doc.progs[id] = { added: Date.now(), used: null }; }
    if (toPerso && !fromCat) id = progToPerso(doc, id);
    const R = doc.progs[id]; Object.assign(R, { name: name.trim() || "Mon programme", days: D.days, adv: clone(D.adv), removed: false });
    if (D.ren && Object.keys(D.ren).length) { R.renamed = Object.assign({}, R.renamed); Object.entries(D.ren).forEach(([a, b]) => { if (sessions[b]) { R.renamed[a] = b; delete R.renamed[b]; } }); }
    if (R.renamed) { Object.keys(sessions).forEach(n => { delete R.renamed[n]; }); if (!Object.keys(R.renamed).length) delete R.renamed; } /* un nom de nouveau utilisé est à sa nouvelle séance */
    if (fromCat) { R.from = catId; R.src = "perso"; delete R.cat; }
    if ((D.adv.wave === "prog" || D.adv.deload) && !R.actAt) R.actAt = todayKey(); // « Progressif » et décharge comptent les semaines à partir d'ici
    if (id === (doc.active || "mine")) { doc.templates = clone(sessions); doc.only = true; } else R.sessions = clone(sessions);
    if (progFixedOn(R.adv) && id === (doc.active || "mine")) delete doc.skips; // jours fixes : plus de « Passer » (ils ne reviennent pas ensuite)
    return id;
  });
}
// une séance terminée : le programme actif a servi (tri « dernière utilisation ») ; « Terminer et garder » sur un programme du
// catalogue = ta version (comme « Modifier »)
// (la dernière utilisation n'est plus écrite à chaque séance : elle est lue dans les séances, champ « prog » → moins de conflits de synchro)
function progTouch(kept) {
  if (!kept) return; const R0 = (progDocR().progs || {})[progActiveId()]; if (!R0 || R0.src !== "cat") return;
  progWrite(doc => { const R = doc.progs[doc.active || "mine"]; R.name = `${R.name} (ma version)`; progToPerso(doc, doc.active || "mine"); });
}
// dernière séance faite avec ce programme (séances d'avant la liste : « Mon programme »)
function progUsed(id) { const R = (progDocR().progs || {})[id], ids = [id].concat((R && R.alias) || []); const w = workouts().find(x => !x.live && (x.prog ? ids.includes(x.prog) : id === "mine")); return w ? w.start : null; }

// ---------- branchements sur le moteur (fourchette, repos, décharge, jours prévus, RIR, fin de séance, générateur, ajout d'exercice) ----------
function progLiveTpl() { const lw = liveWorkout(); return lw ? program()[lw.name] || null : null; }
function progRangeOf(id, base) { const t = progLiveTpl(), r = (t && t.reps && t.reps[id]) || base; return prWave(r, progWeekNow(), progAdv().wave); }
function progRestOf(id, base) { const t = progLiveTpl(); return (t && t.rest && t.rest[id]) || base; }
// la fiche de l'exercice change la fourchette ou le repos : la séance du programme suit si elle a sa propre valeur
function progPatchLive(doc, key, id, v) { const lw = liveWorkout(), t = lw && doc.templates && doc.templates[lw.name]; if (t && t[key] && t[key][id] != null) t[key][id] = v; }
function progUnwave(lo, hi) {
  const A = progAdv(), wk = progWeekNow(); if (A.wave !== "prog" || !wk) return [lo, hi];
  const o = PR_WAVE[(wk - 1) % PR_WAVE.length], l = Math.max(1, lo - o); return [l, Math.max(l + 1, hi - o)];
}
function progDeloadNow() { const A = progAdv(), wk = progWeekNow(); return !!(A.deload && prDeloadWeek(wk, A.every)); }
// RIR : mode expert ou réglage du programme (allumé à la main, il le garde), et « juste aujourd'hui » dans le menu ⋯ de la séance (livraison C : w.rirOff)
function progRirOff() { const lw = liveWorkout(); if (lw && lw.rirOn != null) return !lw.rirOn; return !progAdv().rir; }
// repère de la série : « Série 2/4 · dégressive 10-12 » si la séance du programme le précise
function progSetHint(w, id, nW) {
  const t = (program()[w.name] || {}), plan = t.plan && t.plan[id], base = (t.ex || []).includes(id) ? planSets(t, id) : 0;
  const tot = base ? (isDeload() ? slSets(base, id) : base) + ((w.extra && w.extra[id]) || 0) : 0; // + séries à rattraper (livraison C)
  const p0 = plan && plan.filter(x => x.t !== "w")[nW], p = p0 && { t: p0.t, r: prWave(p0.r, progWeekNow(), progAdv().wave) }, rr = repRange(id); // « Progressif » décale aussi la série par série
  const nwu = plan && !nW ? plan.filter(x => x.t === "w").length : 0, wu = nwu ? ` · ${nwu} échauffement${nwu > 1 ? "s" : ""} prévu${nwu > 1 ? "s" : ""}` : "";
  return `${tot ? `/${tot}` : ""}${p && p.t === "d" ? ` · dégressive ${p.r[0]}-${p.r[1]}` : p && (p.r[0] !== rr[0] || p.r[1] !== rr[1]) ? ` · ${p.r[0]}-${p.r[1]} reps` : ""}${wu}`;
}
// jours fixes (réglage du programme) : les jours de ses séances sont « muscu » pour la nutrition, les autres ne le sont plus
(function () {
  if (typeof plannedType !== "function") return; const pt0 = plannedType;
  plannedType = function (k, I) {
    const A = progAdv(), F = A.fdays || {};
    if (!progFixedOn(A)) return pt0(k, I);
    const wd = (parseKey(k).getDay() + 6) % 7; if (Object.values(F).some(L => (L || []).includes(wd))) return "muscu";
    const t = pt0(k, I); return t === "muscu" ? "repos" : t;
  };
})();
(function () {
  if (typeof finishLive === "function") { const fl0 = finishLive; finishLive = function (keep) { S._progKept = !!(keptOf(liveChanges(), keep).some(c => c.k !== "ss") || (keep && S._ssKept)); S._ssKept = false; return fl0.apply(this, arguments); }; } /* _ssKept : superset seul gardé (livraison C) */
  const fw0 = ACT.finishW; ACT.finishW = function () { const live = !!liveWorkout(), kept = !!S._progKept; S._progKept = false; const r = fw0.apply(this, arguments); if (live && kept) progTouch(true); return r; };
  // la séance note le programme avec lequel elle est faite (tri « dernière utilisation » de Mes programmes)
  const sw0 = ACT.startW; ACT.startW = function () { const had = !!liveWorkout(); const r = sw0.apply(this, arguments); const w = liveWorkout(); if (!had && w && !w.prog) updW(o => { o.prog = progActiveId(); }); return r; };
  // « Remplacer mon programme » du générateur : l'ancien reste dans Mes programmes (nouvelle création, active)
  const gs0 = ACT.genSave; ACT.genSave = el => {
    if (el.dataset.v !== "replace" || !S.gen) return gs0(el);
    const t = {}; S.gen.days.forEach(d => { t[d.name] = { warmup: true, ex: d.ex.map(e => e.id), sets: Object.fromEntries(d.ex.map(e => [e.id, e.sets])) }; });
    if (liveWorkout()) { toast("Termine d'abord ta séance en cours"); return; }
    progCreate(`Fait pour moi · ${Object.keys(t).length} j`, t, true); S.gen = null; closeSheet(); toast("Programme créé et actif 💪 · l'ancien reste dans Mes programmes");
  };
  // « Ajouter un exercice » dans « Modifier le programme » : le même écran que pendant la séance
  const pk0 = ACT.pickEx; ACT.pickEx = el => {
    if (S.exPickFor !== "pedit" || !S.pe || !S.pe.sel) return pk0(el);
    let id = el.dataset.v;
    if (!EX[id] && !customEx()[id]) { const root = /^v_/.test(id) ? Object.keys(EX_DB).find(r => id.startsWith("v_" + r + "_")) : null; id = root ? ensureVariant(root, id) : null; }
    if (!id || customEx()[id]?.deleted) return;
    const t = S.pe.sessions[S.pe.sel]; if (!t.ex.includes(id)) t.ex.push(id);
    S.exPickFor = null; S.exItems = null; closeSheet(); render(); toast("Ajouté : " + getEx(id).name);
  };
  // « Créer + » dans ce même écran : l'exercice créé va dans la séance modifiée (pas dans une séance en cours)
  const xn0 = ACT.exNewOpen; ACT.exNewOpen = function () { const pe = S.exPickFor === "pedit" && S.pe && S.pe.sel; const r = xn0.apply(this, arguments); if (pe && S.cx) { S.cx.add = false; S.cx.pedit = pe; } return r; };
  const cs0 = ACT.cxSave; ACT.cxSave = function () {
    const c = S.cx, pe = c && !c.id && c.pedit, before = new Set(Object.keys(customEx())); const r = cs0.apply(this, arguments);
    if (pe && !S.cx && S.pe && S.pe.sessions[pe]) { const C = customEx(), id = Object.keys(C).find(k => !before.has(k)) || Object.keys(C).find(k => C[k].name === c.name && !C[k].deleted);
      if (id) { const t = S.pe.sessions[pe]; if (!t.ex.includes(id)) t.ex.push(id); S.exPickFor = null; render(); toast("Ajouté : " + getEx(id).name); } }
    return r;
  };
})();

// ---------- écrans ----------
const PROG_ICON = { perso: "🔥", cat: "⚡" };
const fmtRestFr = s => { s = Math.round(+s || 0); const m = Math.floor(s / 60), r = s % 60; return m ? `${m} min${r ? ` ${String(r).padStart(2, "0")}` : ""}` : `${r} s`; };
const agoFr = t => { if (!t) return "jamais fait"; const d = Math.max(0, prDay(todayKey()) - prDay(dateKey(new Date(t)))); /* jours du calendrier */ return d < 1 ? "fait aujourd'hui" : d < 2 ? "fait hier" : d < 7 ? `fait il y a ${d} j` : d < 60 ? `fait il y a ${Math.round(d / 7)} sem.` : `fait il y a ${Math.round(d / 30)} mois`; };
function progMeta(R) {
  const c = R.cat ? progCat(R.cat) : null, n = Object.keys(R.sessions || {}).length;
  if (c && R.src === "cat") return `${c.vol} · ${c.level} · ~${progCatMin(c)} min`;
  const est = Object.values(R.sessions || {}).map(progEstMin).filter(Boolean), m = est.length ? Math.round(est.reduce((a, b) => a + b, 0) / est.length / 5) * 5 : null;
  return `${n} séance${n > 1 ? "s" : ""}${R.days ? ` · ${esc(R.days)} j / semaine` : ""}${m ? ` · ~${m} min` : ""}`;
}
// onglet Séance : prochaine séance du programme actif, « Changer de séance » dessous (maquette programmes, écran 1, sans graphique)
function progSeanceHTML() {
  const I = progInfo(), nx = I.next;
  const chip = `<button class="pchip" data-act="tab" data-v="progs" aria-label="Changer de programme : ${esc(progVu(I.name))}">${esc(progVu(I.name))}${I.week ? ` · semaine ${I.week}` : ""} ⌄</button>`;
  const hero = nx ? `<div class="card phero" data-u="muscu"><div class="psup">${nx.rest ? `Repos aujourd'hui · prochaine séance ${nx.rest === 1 ? "demain" : JOURS_LONG[(new Date().getDay() + nx.rest) % 7]}` : "Prochaine séance"}</div>
      <div class="pname">${esc(seaVu(nx.name))}</div><div class="psub">${nx.ex} exercice${nx.ex > 1 ? "s" : ""}${nx.min ? ` · ~${nx.min} min` : ""}${I.week ? ` · semaine ${I.week}` : ""}</div>
      ${I.deload ? `<div class="psub">Semaine légère : ${slWhat()}</div>` : ""}
      <button class="pgo" data-act="startW" data-v="${esc(nx.name)}">Commencer</button></div>`
    : `<div class="card"><p class="sm">Ton programme n'a pas encore d'exercice.</p><button style="width:100%" data-act="tab" data-v="progs">Mes programmes</button></div>`;
  const chg = S.pChg ? `<div class="pchg">${Object.keys(program()).map(n => `<button class="sec" data-act="startW" data-v="${esc(n)}">${esc(seaVu(n))}</button>`).join("")}</div>` : "";
  return `${chip}${hero}<button class="ghost plink" data-act="pChg" aria-expanded="${!!S.pChg}">Changer de séance ${S.pChg ? "▴" : "▾"}</button>${chg}`;
}
function viewProgs() {
  const v = S.pv || { v: "list" };
  if (v.v === "edit" && S.pe) return statusBanner() + progEditHTML();
  if (v.v === "fiche" && progRec(v.id)) return statusBanner() + progFicheHTML(v.id);
  return statusBanner() + progListHTML();
}
// Mes programmes (option 1, sans favoris) : l'actif en grand, les autres triés par dernière utilisation, 📁 Mes créations replié
function progListHTML() {
  const R = progRecords(), a = progActiveId(), A = progRec(a) || progMineVirtual(), I = progInfo();
  const U = {}; Object.keys(R).forEach(k => { U[k] = progUsed(k) || 0; });
  const others = Object.keys(R).filter(k => k !== a && !R[k].removed).sort((x, y) => U[y] - U[x] || (R[y].added || 0) - (R[x].added || 0));
  const row = k => { const r = R[k]; return `<div class="prow" data-id="${esc(k)}"><div class="prow-in" data-act="progOpen" data-v="${esc(k)}"><span class="pic">${PROG_ICON[r.src] || "🔥"}</span>
      <div class="grow"><div class="b sm">${esc(progVu(r.name))}</div><div class="xs mut">${r.src === "cat" ? "catalogue" : "créé par moi"} · ${agoFr(progUsed(k))}</div></div>
      <button class="psm" data-act="progAct" data-v="${esc(k)}">Activer</button></div></div>`; };
  const mine = Object.keys(R).filter(k => R[k].src === "perso" && k !== a);
  const crea = mine.length ? `<details class="pcrea" ${S.pCrea ? "open" : ""}><summary data-act="pCrea">📁 Mes créations (${mine.length})</summary>
      ${mine.map(k => `<div class="row between pcr"><span class="sm">${esc(progVu(R[k].name))}${R[k].removed ? ` <span class="xs mut">· retiré</span>` : ""}</span>${R[k].removed ? `<button class="psm" data-act="progUnrm" data-v="${esc(k)}">Remettre</button>` : `<button class="psm" data-act="progOpen" data-v="${esc(k)}">Voir</button>`}</div>`).join("")}</details>` : "";
  return `<div class="row between"><div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="workout" aria-label="Retour à Séance">‹</button><h1 style="margin:0">Mes programmes</h1></div>
      <button class="ghost pplus" data-act="progNew" aria-label="Créer un programme">＋</button></div>
    <div class="phero pact" data-u="muscu" data-act="progOpen" data-v="${esc(a)}"><div class="psup">✓ Programme actif · proposé dans Séance</div><div class="pname">${esc(progVu(A.name))}</div>
      <div class="psub">${[I.week ? `semaine ${I.week}` : "", I.next ? `prochaine : ${esc(seaVu(I.next.name))}` : ""].filter(Boolean).join(" · ")}</div></div>
    ${others.length ? `<h3 class="hsec">Récents en premier</h3><div class="plist">${others.map(row).join("")}</div>` : ""}
    ${crea}<button style="width:100%;margin-top:12px" data-act="tab" data-v="explore">Découvrir des programmes</button>
    ${S.pRm ? progRmHTML() : ""}`;
}
// retirer une création (maquette mes-programmes, écran E) : confirmation, « Supprimer pour de bon… » à part, avec une 2e confirmation
function progRmHTML() {
  const R = progRecords()[S.pRm.id]; if (!R) return "";
  if (S.pRm.hard) return `<div class="card pconf"><b>Supprimer « ${esc(progVu(R.name))} » pour de bon ?</b><p class="xs mut">Tes séances déjà faites restent dans ton historique.</p>
    <div class="row" style="gap:8px"><button class="sec grow" data-act="progRmNo">Annuler</button><button class="grow" style="background:var(--red)" data-act="progDel" data-v="${esc(S.pRm.id)}">Supprimer</button></div></div>`;
  return `<div class="card pconf"><b>Retirer « ${esc(progVu(R.name))} » de Mes programmes ?</b><p class="xs mut">Il n'est pas supprimé : tu le retrouves dans 📁 Mes créations.</p>
    <button style="width:100%" data-act="progRmOk" data-v="${esc(S.pRm.id)}">Retirer</button>
    <button class="ghost small" style="width:100%;color:var(--red)" data-act="progRmHard">Supprimer pour de bon…</button><button class="ghost small" style="width:100%" data-act="progRmNo">Annuler</button></div>`;
}
// fiche d'un programme (maquettes programmes écran 4 sans le cycle, et mes-programmes-2 écran 3)
function progFicheHTML(id) {
  const R = progRec(id), a = progActiveId(), on = id === a, recs = progRecords();
  const inList = !R.catalog && !recs[id]?.removed || (R.catalog && Object.keys(recs).some(k => recs[k].src === "cat" && recs[k].cat === R.cat && !recs[k].removed));
  const wk = on ? progWeekNow() : null, names = Object.keys(R.sessions);
  return `<div class="row between"><button class="ghost amback" data-act="progBack" aria-label="Retour">‹</button><button class="ghost hlink" data-u="muscu" data-act="progEdit" data-v="${esc(id)}">Modifier</button></div>
    <h1 style="margin:2px 0 4px">${esc(progVu(R.name))}</h1><div class="sm mut">${esc(progMeta(R))}${wk ? ` · semaine ${wk}` : ""}</div>
    <div class="plist" style="margin-top:12px">${names.map(n => `<div class="prow-in pses"><span class="pic">▲</span><div class="grow"><div class="b sm">${esc(seaVu(n))}</div><div class="xs mut">${(R.sessions[n].ex || []).length} exercices${progMuscles(R.sessions[n]) ? ` · ${esc(progMuscles(R.sessions[n]))}` : ""}</div></div></div>`).join("") || `<p class="sm mut" style="padding:12px">Aucune séance.</p>`}</div>
    ${on ? `<div class="pon">✓ Programme actif</div>` : `${R.src === "cat" && typeof painCardHTML === "function" ? painCardHTML(painSwaps(clone(R.sessions || {}), false)) : ""}<button class="pgo2" data-act="progAct" data-v="${esc(id)}">Rendre actif</button>
      ${inList ? "" : `<button class="sec pgo3" data-act="progAdd" data-v="${esc(id)}">＋ Ajouter à mes programmes</button><p class="xs mut c">« Rendre actif » l'ajoute aussi automatiquement</p>`}
      <p class="xs mut c">Remplace ${progRec(a) ? esc(progVu(progRec(a).name)) : "ton programme"} dans Séance · ta progression est gardée</p>`}`;
}
// « Modifier le programme » (maquettes personnaliser-programme, series-reps, reglages-experts écran 1) : un brouillon, « Enregistrer »
function progEditStart(id) {
  const R = progRec(id); if (!R) return;
  S.pe = { id, name: R.name, days: R.days || Object.keys(R.sessions).length, order: Object.keys(R.sessions), sessions: clone(R.sessions), adv: Object.assign({}, PROG_ADV0, clone(R.adv || {})), cat: R.src === "cat" || !!R.catalog, sel: null, exi: null, sets: false, rmS: null, rmE: null,
    base: JSON.stringify(R.sessions), warmT: false }; // base : pour refuser un brouillon devenu ancien ; warmT : l'interrupteur a été touché
  const ws = S.pe.order.map(n => S.pe.sessions[n].warmup !== false); S.pe.adv.warm = ws.some(Boolean); // séances mélangées : chacune garde le sien tant qu'on ne touche pas
  S.pv = { v: "edit", id };
}
function progEditHTML() {
  const D = S.pe;
  if (D.sel && D.sessions[D.sel]) { const t = D.sessions[D.sel]; if (D.exi != null && t.ex[D.exi]) return D.sets ? peSetsHTML(t, t.ex[D.exi]) : peExHTML(t, t.ex[D.exi]); return peSesHTML(t); }
  const A = D.adv, tg = (k, on) => `<button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" data-act="peAdv" data-k="${k}"><i></i></button>`;
  const rows = D.order.map((n, v) => `<div class="pdrow" data-v="${v}"><button class="editrm" data-act="peRmS" data-v="${esc(n)}" aria-label="Retirer ${esc(seaVu(n))}">−</button>
      <div class="grow" data-act="peSel" data-v="${esc(n)}"><div class="b sm">${esc(seaVu(n))}</div><div class="xs mut">${(D.sessions[n].ex || []).length} exercices ›</div></div><span class="pdh" role="button" aria-label="Glisser pour changer l'ordre">≡</span></div>`).join("");
  const conf = D.rmS ? `<div class="card pconf"><b>Retirer la séance « ${esc(seaVu(D.rmS))} » ?</b><p class="xs mut">Tes séances déjà faites restent dans ton historique.</p><div class="row" style="gap:8px"><button class="sec grow" data-act="peRmNo">Annuler</button><button class="grow" style="background:var(--red)" data-act="peRmSOk">Retirer</button></div></div>` : "";
  const wd = ["L", "M", "M", "J", "V", "S", "D"];
  return `<div class="row between"><button class="ghost hlink" data-u="muscu" data-act="peCancel">Annuler</button><button class="ghost hlink" data-u="muscu" data-act="peSave">Enregistrer</button></div>
    <h1 style="margin:2px 0 10px">Modifier le programme</h1>
    <div class="pfield"><label for="peName">Nom</label><input id="peName" data-input="peName" value="${esc(D.name)}" maxlength="40"></div>
    <div class="pfield row between"><span class="b sm">Jours par semaine</span><div class="pstep"><button data-act="peDays" data-v="-1" aria-label="Moins">−</button><b>${esc(D.days)}</b><button data-act="peDays" data-v="1" aria-label="Plus">＋</button></div></div>
    <h3 class="hsec">Séances</h3>${conf}<div class="pdl" data-drop="peDropS">${rows || `<p class="sm mut">Aucune séance.</p>`}</div>
    <button class="ghost hlink" data-u="muscu" data-act="peAddS">＋ Ajouter une séance</button>
    ${D.cat ? `<p class="xs mut pnote">Programme du catalogue : tes changements créent <b>ta version</b>, l'original reste dans le catalogue.</p>` : ""}
    <details class="padv" ${S.peAdvOpen ? "open" : ""}><summary data-act="peAdvT" class="hsec">Réglages avancés ▾</summary>
      <div class="plist">
        <div class="prow-in"><div class="grow"><div class="b sm">Noter le RIR</div><div class="xs mut">${xpOn("xRir") ? "déjà allumé pour tous tes programmes, dans Réglages › Séance" : "reps en réserve après chaque série"}</div></div>${xpOn("xRir") ? "" : tg("rirOn", A.rirOn === true)}</div>
        <div class="prow-in"><div class="grow"><div class="b sm">Semaine légère</div><div class="xs mut">environ moitié moins de séries, mêmes charges</div></div>${tg("deload", A.deload)}</div>
        ${A.deload ? `<div class="prow-in"><span class="sm grow">toutes les</span><div class="pstep"><button data-act="peEvery" data-v="-1" aria-label="Moins">−</button><b>${esc(A.every)}</b><button data-act="peEvery" data-v="1" aria-label="Plus">＋</button></div><span class="sm">semaines</span></div>` : ""}
        <div class="prow-in"><div class="grow"><div class="b sm">Reps chaque semaine</div><div class="xs mut">${A.wave === "prog" ? "Progressif : les reps visées baissent d'une par semaine (+2, +1, 0, −1 sur 4 semaines) et la charge conseillée monte" : "Fixes : la même fourchette chaque semaine"}</div></div>
          <div class="segtabs psegs"><button class="${A.wave !== "prog" ? "on" : ""}" data-act="peWave" data-v="fixe">Fixes</button><button class="${A.wave === "prog" ? "on" : ""}" data-act="peWave" data-v="prog">Progressif</button></div></div>
        <div class="prow-in"><div class="grow"><div class="b sm">Échauffement auto</div><div class="xs mut">la ligne « Échauffement » en haut de la séance</div></div>${tg("warm", A.warm)}</div>
        <div class="prow-in"><div class="grow"><div class="b sm">Jours fixes</div><div class="xs mut">${A.fixed ? "chaque séance a ses jours" : "sinon : la prochaine séance dans l'ordre"}</div></div>${tg("fixed", A.fixed)}</div>
        ${A.fixed ? D.order.map(n => `<div class="prow-in"><span class="sm grow">${esc(seaVu(n))}</span><div class="pdays">${wd.map((l, i) => `<button class="${(A.fdays[n] || []).includes(i) ? "on" : ""}" data-act="peDay" data-s="${esc(n)}" data-d="${i}" aria-label="${JOURS_LONG[(i + 1) % 7]}">${l}</button>`).join("")}</div></div>`).join("") : ""}
      </div><p class="xs mut" style="margin:6px 4px">Valable pour ce programme.</p></details>`;
}
function peLine(t, id) { const r = (t.reps && t.reps[id]) || repRangeBase(id), mt = mtOf(id); return `${planSets(t, id)} × ${mt === "time" || mt === "dist" ? "" : `${r[0]}-${r[1]}`}${mt === "time" || mt === "dist" ? "séries" : ""} · repos ${fmtRestFr((t.rest && t.rest[id]) || restDefault(id))}`; }
function peSesHTML(t) {
  const D = S.pe, conf = D.rmE != null && t.ex.includes(D.rmE) ? `<div class="card pconf"><b>Retirer ${esc(getEx(D.rmE).name)} ?</b><div class="row" style="gap:8px;margin-top:8px"><button class="sec grow" data-act="peRmNo">Annuler</button><button class="grow" style="background:var(--red)" data-act="peRmEOk">Retirer</button></div></div>` : "";
  const rows = t.ex.map((id, i) => `<div class="pdrow" data-v="${i}"><button class="editrm" data-act="peRmE" data-v="${i}" aria-label="Retirer ${esc(getEx(id).name)}">−</button>
      <div class="grow" data-act="peEx" data-v="${i}"><div class="b sm">${esc(getEx(id).name)}</div><div class="xs mut">${esc(peLine(t, id))} ›</div></div><span class="pdh" role="button" aria-label="Glisser pour changer l'ordre">≡</span></div>`).join("");
  return `<div class="row between"><button class="ghost hlink" data-u="muscu" data-act="peUp">‹ Programme</button><button class="ghost hlink" data-u="muscu" data-act="peUp">OK</button></div>
    <div class="pfield"><label for="peSName">Séance</label><input id="peSName" data-input="peSName" value="${esc(D.sel)}" maxlength="30"></div>
    ${conf}<div class="pdl" data-drop="peDropE">${rows || `<p class="sm mut">Aucun exercice.</p>`}</div>
    <button class="ghost hlink" data-u="muscu" data-act="peAddEx">＋ Ajouter un exercice</button>
    <p class="xs mut" style="margin:6px 4px">Tap sur un exercice : séries, reps visées, repos, variante. Même écran « Ajouter un exercice » que pendant la séance.</p>`;
}
function peExHTML(t, id) {
  const x = getEx(id), r = (t.reps && t.reps[id]) || repRangeBase(id), mt = mtOf(id), rest = (t.rest && t.rest[id]) || restDefault(id), vars = typeof exVariants === "function" ? exVariants(id) : [];
  const n = planSets(t, id), others = t.ex.filter(x => x !== id), g = t.ss && t.ss[id], mate = g ? others.find(x => t.ss[x] === g) || "" : "";
  const opts = []; for (let s = 30; s <= 300; s += 15) opts.push(s);
  return `<div class="row between"><button class="ghost hlink" data-u="muscu" data-act="peExUp">‹ ${esc(S.pe.sel)}</button><button class="ghost hlink" data-u="muscu" data-act="peExUp">OK</button></div>
    <h1 style="margin:2px 0 10px">${esc(x.name)}</h1>
    <div class="pfield row between"><span class="b sm">Séries</span><div class="pstep"><button data-act="peSetsN" data-v="-1" aria-label="Moins">−</button><b>${n}</b><button data-act="peSetsN" data-v="1" aria-label="Plus">＋</button></div></div>
    ${mt === "time" || mt === "dist" ? "" : `<div class="pfield row between"><span class="b sm">Reps visées</span><div class="pstep"><button data-act="peReps" data-v="-1" aria-label="Moins">−</button><b>${esc(r[0])}-${esc(r[1])}</b><button data-act="peReps" data-v="1" aria-label="Plus">＋</button></div></div>`}
    <div class="pfield row between"><label class="b sm" for="peRest">Repos</label><select id="peRest" data-input="peRest" style="width:auto">${opts.map(s => `<option value="${s}" ${s === rest ? "selected" : ""}>${fmtRestFr(s)}</option>`).join("")}</select></div>
    ${vars.length > 1 ? `<div class="pfield row between"><label class="b sm" for="peVar">Variante</label><select id="peVar" data-input="peVar" style="width:auto;max-width:60%">${vars.map(v => `<option value="${esc(v.id || v.key)}" ${(v.id || v.key) === id ? "selected" : ""}>${esc(v.name || v.key)}</option>`).join("")}</select></div>` : ""}
    ${others.length ? `<div class="pfield row between"><label class="b sm" for="peSS">Superset</label><select id="peSS" data-input="peSS" style="width:auto;max-width:60%"><option value="">Aucun</option>${others.map(x => `<option value="${esc(x)}" ${x === mate ? "selected" : ""}>avec ${esc(getEx(x).name)}</option>`).join("")}</select></div>` : ""}
    <div class="pfield row between"><span class="sm mut">Charge de départ</span><span class="sm">auto (dernière fois)</span></div>
    <button class="ghost hlink" style="display:block;margin:8px auto" data-u="muscu" data-act="peSetsOpen">Régler série par série ›</button>`;
}
const SET_T = [["n", "normale"], ["w", "échauffement"], ["d", "dégressive"]];
function pePlanW(t, id) { if (!t.plan || !t.plan[id]) t.plan = Object.assign({}, t.plan, { [id]: pePlan(t, id) }); return t.plan[id]; } // le plan n'existe qu'à la 1re modification
function pePlan(t, id) { if (t.plan && t.plan[id]) return t.plan[id]; const r = (t.reps && t.reps[id]) || repRangeBase(id); return Array.from({ length: planSets(t, id) }, () => ({ r: r.slice(), t: "n" })); }
function peSetsHTML(t, id) {
  const P = pePlan(t, id); let k = 0;
  return `<div class="row between"><button class="ghost hlink" data-u="muscu" data-act="peSetsUp">‹ ${esc(getEx(id).name)}</button><button class="ghost hlink" data-u="muscu" data-act="peSetsUp">OK</button></div>
    <h1 style="margin:2px 0 10px">Série par série</h1>
    <div class="plist"><div class="psetrow xs mut b"><span>Série</span><span>Reps visées</span><span>Type</span><span></span></div>
    ${P.map((z, i) => `<div class="psetrow"><span class="b sm">${z.t === "w" ? "Échauf." : ++k}</span>
      <select data-input="pePr" data-i="${i}" aria-label="Reps visées">${PR_RANGES.map(r => `<option value="${r[0]}-${r[1]}" ${r[0] === z.r[0] && r[1] === z.r[1] ? "selected" : ""}>${r[0]} – ${r[1]}</option>`).join("")}${PR_RANGES.some(r => r[0] === z.r[0] && r[1] === z.r[1]) ? "" : `<option selected value="${esc(z.r[0])}-${esc(z.r[1])}">${esc(z.r[0])} – ${esc(z.r[1])}</option>`}</select>
      <select data-input="pePt" data-i="${i}" aria-label="Type de série">${SET_T.map(([v, l]) => `<option value="${v}" ${z.t === v ? "selected" : ""}>${l}</option>`).join("")}</select>
      <button class="ghost small" data-act="pePDel" data-i="${i}" aria-label="Retirer cette série">✕</button></div>`).join("")}</div>
    <button class="ghost hlink" data-u="muscu" data-act="pePAdd">＋ Ajouter une série</button>
    <p class="xs mut" style="margin:6px 4px">Replié par défaut : la plupart des gens n'en ont pas besoin.</p>`;
}
// Explorer › Programmes : le catalogue (cartes couleur Muscu)
function progCatalogCards() { return PROG_CAT.map(c => ({ u: "muscu", t: c.name, s: `${c.level} · ~${progCatMin(c)} min`, act: "progOpen", v: "cat:" + c.id, q: `programme ${c.name} ${c.level} ${c.goal} ${c.desc}` })); }

// ---------- actions ----------
const peT = () => S.pe.sessions[S.pe.sel];
function peSetPlanLen(t, id, n) { if (!t.plan || !t.plan[id]) { t.sets = Object.assign({}, t.sets, { [id]: n }); return; } const P = t.plan[id], work = P.filter(z => z.t !== "w"); if (n > work.length) P.push(clone(work[work.length - 1] || { r: repRangeBase(id), t: "n" })); else if (n < work.length) { const j = P.lastIndexOf(work[work.length - 1]); P.splice(j, 1); } t.sets = Object.assign({}, t.sets, { [id]: P.filter(z => z.t !== "w").length }); }
function progUndoBar(text, id) {
  document.querySelectorAll(".pundo").forEach(x => x.remove());
  const b = document.createElement("div"); b.className = "pundo"; b.innerHTML = `<span>${esc(text)}</span><button data-act="progUndo" data-v="${esc(id)}">Annuler</button>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 5000);
}
Object.assign(ACT, {
  pChg: () => { S.pChg = !S.pChg; render(); },
  progOpen: el => { let id = el.dataset.v; if (/^cat:/.test(id)) id = progCatEntry(id.slice(4)); if (!progRec(id)) return; if (S.tab !== "progs") S.pvFrom = S.tab; S.pv = { v: "fiche", id }; S.pRm = null; S.tab = "progs"; S.sheet = null; window.scrollTo(0, 0); render(); },
  progBack: () => { const back = S.pvFrom && S.pvFrom !== "progs" ? S.pvFrom : null; S.pv = { v: "list" }; S.pvFrom = null; if (back) ACT.tab({ dataset: { v: back } }); else { window.scrollTo(0, 0); render(); } },
  progAct: el => { const id = progActivate(el.dataset.v); if (id) { S.pv = { v: "list" }; S.pvFrom = null; window.scrollTo(0, 0); render(); } },
  progAdd: el => { const v = el.dataset.v, id = /^cat:/.test(v) ? progAddCat(v.slice(4)) : (progUnremove(v), v); toast("Ajouté à Mes programmes"); S.pv = { v: "fiche", id }; render(); },
  progNew: () => openSheet(() => `<h2>Nouveau programme</h2>
    <button style="width:100%;margin-bottom:8px" data-act="progGen">✨ Fait pour moi</button><p class="xs mut" style="margin:-2px 2px 10px">Ton objectif, tes jours, ton temps → un programme sur mesure.</p>
    <button class="sec" style="width:100%" data-act="progBlank">Programme vide</button><button class="ghost small" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button>`),
  progGen: () => { closeSheet(); ACT.genOpen(); },
  progBlank: () => { closeSheet(); const id = progCreate("Nouveau programme", { "Séance A": { warmup: true, ex: [] } }, false); progEditStart(id); S.pe.fresh = true; render(); },
  progRmOk: el => { const id = el.dataset.v, n = (progRecords()[id] || {}).name; S.pRm = null; if (progRemove(id)) progUndoBar(`${progVu(n)} retiré de Mes programmes`, id); render(); },
  progRmNo: () => { S.pRm = null; render(); },
  progRmHard: () => { S.pRm.hard = true; render(); },
  progDel: el => { const n = (progRecords()[el.dataset.v] || {}).name; S.pRm = null; if (progDelete(el.dataset.v)) toast(`${progVu(n)} supprimé`); render(); },
  progUnrm: el => { progUnremove(el.dataset.v); render(); },
  progUndo: el => { progUnremove(el.dataset.v); document.querySelectorAll(".pundo").forEach(x => x.remove()); render(); },
  pCrea: () => { S.pCrea = !S.pCrea; setTimeout(render, 0); },
  progEdit: el => { progEditStart(el.dataset.v); window.scrollTo(0, 0); render(); },
  peCancel: () => { const id = S.pe && S.pe.id; if (S.pe && S.pe.fresh) progDelete(id); S.pe = null; S.pv = progRec(id) ? { v: "fiche", id } : { v: "list" }; render(); },
  peSave: () => {
    const D = S.pe; if (!D) return;
    if (D.warmT) D.order.forEach(n => { D.sessions[n].warmup = !!D.adv.warm; });
    const cur = /^cat:/.test(D.id) ? null : progRec(D.id);
    if (cur && JSON.stringify(cur.sessions) !== D.base) { S.pe = null; S.pv = { v: "fiche", id: D.id }; toast("Ton programme a changé entre-temps (séance gardée) : rouvre « Modifier »"); render(); return; }
    Object.keys(D.adv.fdays || {}).forEach(n => { if (!D.order.includes(n)) delete D.adv.fdays[n]; });
    if (D.id === progActiveId() && liveWorkout() && D.order.join() !== Object.keys(progCur()).join() && !D.order.includes(liveWorkout().name)) { toast("Termine d'abord ta séance en cours"); return; }
    const id = progSaveEdit(D); S.pe = null; S.pv = { v: "fiche", id }; toast("Programme enregistré"); window.scrollTo(0, 0); render();
  },
  peDays: el => { S.pe.days = Math.max(1, Math.min(7, S.pe.days + +el.dataset.v)); render(); },
  peAdv: el => { const A = S.pe.adv, k = el.dataset.k; A[k] = !A[k]; if (k === "warm") S.pe.warmT = true; if (k === "fixed" && A.fixed && !Object.keys(A.fdays || {}).length) A.fdays = {}; render(); },
  peAdvT: () => { S.peAdvOpen = !S.peAdvOpen; setTimeout(render, 0); },
  peEvery: el => { S.pe.adv.every = Math.max(3, Math.min(12, (S.pe.adv.every || 6) + +el.dataset.v)); render(); },
  peWave: el => { S.pe.adv.wave = el.dataset.v; render(); },
  peDay: el => { const F = S.pe.adv.fdays = S.pe.adv.fdays || {}, n = el.dataset.s, d = +el.dataset.d; const L = F[n] || []; F[n] = L.includes(d) ? L.filter(x => x !== d) : [...L, d].sort(); render(); },
  peSel: el => { S.pe.sel = el.dataset.v; S.pe.exi = null; S.pe.rmE = null; window.scrollTo(0, 0); render(); },
  peUp: () => { const nm = (document.getElementById("peSName")?.value || "").trim(); peRename(nm); const a = document.activeElement; if (a && a.blur && a.id === "peSName") a.blur(); /* le clavier se ferme, l'écran se redessine */ S.pe.sel = null; S.pe.rmE = null; window.scrollTo(0, 0); render(); },
  peRmS: el => { S.pe.rmS = el.dataset.v; render(); },
  peRmNo: () => { S.pe.rmS = null; S.pe.rmE = null; render(); },
  peRmSOk: () => { const D = S.pe, n = D.rmS; D.order = D.order.filter(x => x !== n); delete D.sessions[n]; D.rmS = null; render(); },
  peAddS: () => { const D = S.pe; let k = D.order.length + 1, n = `Séance ${String.fromCharCode(64 + k)}`; while (D.sessions[n] || n === "Séance libre") n = `Séance ${String.fromCharCode(64 + ++k)}`; D.sessions[n] = { warmup: !!D.adv.warm, ex: [] }; D.order.push(n); D.sel = n; render(); },
  peRmE: el => { S.pe.rmE = peT().ex[+el.dataset.v]; render(); }, // l'exercice (pas sa place : la liste peut bouger)
  peRmEOk: () => { const t = peT(), id = S.pe.rmE, j = t.ex.indexOf(id); if (j < 0) { S.pe.rmE = null; render(); return; } t.ex.splice(j, 1); ["sets", "reps", "rest", "plan", "ss"].forEach(k => { if (t[k]) delete t[k][id]; }); if (t.ss) { const m = sxTplSS(t); if (Object.keys(m).length) t.ss = m; else delete t.ss; } S.pe.rmE = null; render(); },
  peAddEx: () => { ACT.addEx(); S.exPickFor = "pedit"; },
  peEx: el => { S.pe.exi = +el.dataset.v; S.pe.sets = false; window.scrollTo(0, 0); render(); },
  peExUp: () => { S.pe.exi = null; render(); },
  peSetsN: el => { const t = peT(), id = t.ex[S.pe.exi], base = planSets(t, id), n = base + +el.dataset.v; if (n < 1 || (n > base && n > 10)) return; /* « − » marche même au-delà de 10 (la dernière fois) */ peSetPlanLen(t, id, n); render(); },
  peReps: el => { const t = peT(), id = t.ex[S.pe.exi], r = (t.reps && t.reps[id]) || repRangeBase(id); t.reps = Object.assign({}, t.reps, { [id]: prRangeStep(r, +el.dataset.v) }); render(); },
  peSetsOpen: () => { S.pe.sets = true; render(); },
  peSetsUp: () => { S.pe.sets = false; render(); },
  pePAdd: () => { const t = peT(), id = t.ex[S.pe.exi], P = pePlanW(t, id); P.push(clone(P.filter(z => z.t !== "w").slice(-1)[0] || { r: repRangeBase(id), t: "n" })); t.sets = Object.assign({}, t.sets, { [id]: P.filter(z => z.t !== "w").length }); render(); },
  pePDel: el => { const t = peT(), id = t.ex[S.pe.exi], P = pePlanW(t, id); if (P.filter(z => z.t !== "w").length <= 1 && P[+el.dataset.i].t !== "w") return; P.splice(+el.dataset.i, 1); t.sets = Object.assign({}, t.sets, { [id]: P.filter(z => z.t !== "w").length }); render(); },
  peDropS: (from, to) => { const o = S.pe.order, [x] = o.splice(from, 1); o.splice(to, 0, x); render(); },
  peDropE: (from, to) => { const e = peT().ex, [x] = e.splice(from, 1); e.splice(to, 0, x); render(); }
});
function peRename(nm) {
  const D = S.pe, old = D.sel; if (!nm || nm === old) return true; if (nm === "Séance libre" || D.sessions[nm]) return false;
  D.sessions[nm] = D.sessions[old]; delete D.sessions[old]; D.order = D.order.map(x => x === old ? nm : x); D.ren = Object.assign({}, D.ren);
  Object.keys(D.ren).forEach(k => { if (D.ren[k] === old) D.ren[k] = nm; }); if (D.base && old in JSON.parse(D.base)) D.ren[old] = nm; /* seulement les noms déjà enregistrés (pas les noms de passage) */
  delete D.ren[nm]; /* renommer A → B → A : plus de renommage */
  if (D.adv.fdays && D.adv.fdays[old]) { D.adv.fdays[nm] = D.adv.fdays[old]; delete D.adv.fdays[old]; } D.sel = nm;
  return true;
}
document.addEventListener("change", ev => {
  const el = ev.target, k = el && el.dataset && el.dataset.input; if (!S.pe || !k) return;
  if (k === "peName") S.pe.name = el.value;
  else if (k === "peSName") { if (peRename(el.value.trim()) === false) { el.value = S.pe.sel; toast("Ce nom est déjà pris"); } } /* refus visible */
  else if (k === "peRest") { const t = peT(), id = t.ex[S.pe.exi]; t.rest = Object.assign({}, t.rest, { [id]: +el.value }); }
  else if (k === "peVar") { const t = peT(), i = S.pe.exi, old = t.ex[i]; let id = el.value; if (!EX[id] && !customEx()[id]) { const root = /^v_/.test(id) ? Object.keys(EX_DB).find(r => id.startsWith("v_" + r + "_")) : null; id = root ? ensureVariant(root, id) : null; } if (!id || t.ex.includes(id)) { render(); return; }
    t.ex[i] = id; ["sets", "reps", "rest", "plan", "ss"].forEach(q => { if (t[q] && t[q][old] != null) { t[q][id] = t[q][old]; delete t[q][old]; } }); render(); }
  else if (k === "peSS") { const t = peT(), id = t.ex[S.pe.exi], to = el.value; t.ss = Object.assign({}, t.ss); delete t.ss[id];
    if (to && t.ex.includes(to)) { let g = t.ss[to]; if (!g) { const used = new Set(Object.values(t.ss)); g = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").find(L => !used.has(L)) || "Z"; t.ss[to] = g; } t.ss[id] = g; }
    const m = sxTplSS(t); if (Object.keys(m).length) t.ss = m; else delete t.ss; render(); }
  else if (k === "pePr") { const t = peT(), id = t.ex[S.pe.exi], [a, b] = el.value.split("-").map(Number); pePlanW(t, id)[+el.dataset.i].r = [a, b]; }
  else if (k === "pePt") { const t = peT(), id = t.ex[S.pe.exi], P = pePlanW(t, id), z = P[+el.dataset.i]; if (el.value === "w" && z.t !== "w" && P.filter(x => x.t !== "w").length <= 1) { toast("Garde au moins une série de travail"); render(); return; } z.t = el.value; t.sets = Object.assign({}, t.sets, { [id]: t.plan[id].filter(z => z.t !== "w").length }); render(); }
});
document.addEventListener("input", ev => { if (S.pe && ev.target && ev.target.id === "peName") S.pe.name = ev.target.value; });
// glisser ≡ (même geste que « Modifier la séance ») : la ligne suit le doigt ; au lâcher, ACT[data-drop](depuis, vers)
document.addEventListener("pointerdown", ev => {
  const h = ev.target.closest?.(".pdh"), row = h?.closest(".pdrow"), list = row?.closest(".pdl"); if (!list) return;
  ev.preventDefault();
  const rows = [...list.querySelectorAll(".pdrow")], from = rows.indexOf(row), y0 = ev.clientY, box = rows.map(r => r.getBoundingClientRect());
  const mids = box.map(b => b.top + b.height / 2), gap = rows.length > 1 ? box[1].top - box[0].bottom : 0, hgt = box[from].height + gap;
  let k = from; S.dragging = true; row.classList.add("drag"); try { h.setPointerCapture(ev.pointerId); } catch (e) { /* déjà relâché */ }
  const move = e => { const dy = e.clientY - y0; row.style.transform = `translateY(${dy}px)`; k = rows.filter((r, j) => j !== from && mids[j] < mids[from] + dy).length;
    rows.forEach((r, j) => { if (j === from) return; const s = from < k && j > from && j <= k ? -hgt : k < from && j >= k && j < from ? hgt : 0; r.style.transform = s ? `translateY(${s}px)` : ""; }); };
  const up = () => { h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up);
    rows.forEach(r => { r.style.transform = ""; }); row.classList.remove("drag"); S.dragging = false;
    if (k !== from && ACT[list.dataset.drop]) ACT[list.dataset.drop](from, k); else if (pendingRender) render(); };
  h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
});
// glisser une ligne de Mes programmes : → « Rendre actif », ← « Retirer » (création : confirmation ; catalogue : bandeau « Annuler »)
document.addEventListener("pointerdown", ev => {
  const row = ev.target.closest?.(".prow"); if (!row || ev.target.closest("button")) return;
  const inn = row.querySelector(".prow-in"), x0 = ev.clientX, y0 = ev.clientY, W = row.getBoundingClientRect().width; let dx = 0, on = false;
  const move = e => { const ddx = e.clientX - x0; if (!on) { if (Math.abs(e.clientY - y0) > 10) return end(); if (Math.abs(ddx) < 12) return; on = true; S.dragging = true; }
    dx = ddx; inn.style.transform = `translateX(${dx}px)`; row.dataset.sw = dx > 0 ? "act" : "rm"; };
  const end = () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", end); document.removeEventListener("pointercancel", end);
    inn.style.transform = ""; delete row.dataset.sw; if (!on) return; S.dragging = false; S._swiped = Date.now();
    const id = row.dataset.id, R = progRecords()[id];
    if (dx > W * 0.3) { progActivate(id); render(); }
    else if (dx < -W * 0.3 && R) { if (R.src === "perso") { S.pRm = { id }; render(); setTimeout(() => { const c = document.querySelector(".pconf"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "center", behavior: "smooth" }); }, 30); } /* la question apparaît sous les yeux */ else if (progRemove(id)) { progUndoBar(`${progVu(R.name)} retiré de Mes programmes`, id); render(); } }
    else if (pendingRender) render(); };
  document.addEventListener("pointermove", move); document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
});
document.addEventListener("click", ev => { if (S._swiped && Date.now() - S._swiped < 400 && ev.target.closest?.(".prow")) { ev.stopPropagation(); ev.preventDefault(); } }, true);
