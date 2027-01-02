// ===================== LA FIN DE LA SÉANCE (lot 2 du cahier « la séance et les réglages », 28/12/2026) =====================
// LA RÈGLE LA PLUS IMPORTANTE : la séance est enregistrée dès qu'on touche « Terminer », avant même d'afficher la carte.
// Appli quittée, téléphone éteint, plus de réseau : elle est quand même dans le profil. « Partager » et « Terminé » n'enregistrent rien.
// 1) Une seule petite fenêtre, et seulement s'il reste des exercices : « On s'arrête là ? ». Tout au début (moins de 5 minutes ou une
//    seule série), « Déjà fini ? » la remplace : jamais deux fenêtres à la suite. Rien à cocher dedans.
// 2) Le bilan (finvue.js) : « Séance enregistrée » et « Annuler » pendant 10 secondes ; « Ce qu'il restait », fermé, toutes les cases vides.
//    Pas coché = pas compté, et valable aujourd'hui seulement.
// 3) Pendant la séance : la barre « Tout est fait », et le personnage qui voit l'oubli (« Séries 2 et 3 faites ? »).
// 4) Au retour dans l'appli après 3 h sans série : « Séance oubliée ? » (la fermeture toute seule après 5 h ne change pas).
// 5) Sur l'accueil, le reste de la journée : « …, c'est fait ! », « Corriger » et une croix.
// Rien n'est écrit deux fois : la fin passe toujours par finishLive (program.js, seancec.js), les règles n'ont qu'une écriture.
// Indépendant du type de séance : les autres sports réutiliseront cette page (fsGo, le journal, le bilan).
const FS = { undoMs: 10000, earlyMin: 5, forgotH: 3, askMs: 8000 };
const fsImg = (k, cl) => (typeof KETTLE === "object" && KETTLE[k] ? `<img class="${cl}" src="${KETTLE[k].src}" width="${KETTLE[k].w}" height="${KETTLE[k].h}" alt="" aria-hidden="true">` : "");
const fsPl = (n, un, des) => `${n} ${n > 1 ? des || un + "s" : un}`;
const fsWork = e => (e.sets || []).filter(s => !s.wu).length;
const fsVis = e => !e.hidden && !e.dropped && !e.swapped && !e.put; // put : reporté aujourd'hui (pendant.js)

// ---------- le journal : tout ce que la fin écrit, pour pouvoir le remettre (« Annuler », case décochée) ----------
let fsJ = null; // { before: { clé: le document d'avant, ou null s'il n'existait pas }, draft, id }
(function () {
  const s0 = Store.set, d0 = Store.del, note = id => { if (fsJ && !(id in fsJ.before)) fsJ.before[id] = Store.docs[id] == null ? null : clone(Store.docs[id]); };
  Store.set = function (id) { note(id); return s0.apply(this, arguments); }; Store.del = function (id) { note(id); return d0.apply(this, arguments); };
})();
// tout redevient comme avant « Terminer » : séance, programme, carte, profil
function fsRestore(J) { const keep = fsJ; fsJ = null; try { Object.keys(J.before).forEach(k => { const v = J.before[k]; if (v === null) { if (Store.docs[k] != null) Store.del(k); } else Store.set(k, clone(v)); }); } finally { fsJ = keep; } }

// ---------- ce qu'il reste ----------
// exercices pas finis : des séries prévues pas cochées, ou aucune série
function fsLeft(w) {
  const U = uncheckedInfo(), L = new Set(U ? U.items.map(x => x.i).filter(i => !w.ex[i].put) : []); // reporté : déjà décidé, on ne le redemande pas
  (w.ex || []).forEach((e, i) => { if (fsVis(e) && !e.done && !(e.sets || []).length) L.add(i); }); return L.size;
}
// « Déjà fini ? » : moins de 5 minutes, ou une seule série faite (détail validé le 28/12)
const fsEarly = w => wDurMs(w) < FS.earlyMin * 60000 || (w.ex || []).reduce((n, e) => n + fsWork(e), 0) <= 1;
// tout est coché : séries faites et séries prévues (null : séance sans programme, ou il reste quelque chose)
function fsAllDone(w) {
  if (!w || w.name === "Séance libre" || !program()[w.name] || fsLeft(w)) return null; const plan = sxPlanOf(w);
  const n = (w.ex || []).filter(fsVis).reduce((k, e) => k + fsWork(e), 0), p = [...new Set((w.ex || []).filter(fsVis).map(e => e.id))].reduce((k, id) => k + plan(id), 0);
  return n > 1 && p > 0 ? { n, p: Math.max(n, p) } : null;
}
// les lignes de « Ce qu'il restait », relevées juste avant d'enregistrer : séries pas cochées, puis changements du jour
function fsLines(w, U, r) {
  const L = [], seen = {}, key = (k, x) => { const id = `${k}:${x.id}`; seen[id] = (seen[id] || 0) + 1; return seen[id] > 1 ? `${id}#${x.i}` : id; }, nm = id => getEx(id).name;
  (U ? U.items : []).forEach(x => { const e = w.ex[x.i]; if (!e) return;
    if (fsWork(e) && x.ok) L.push({ key: key("done", x), k: "done", i: x.i, id: x.id, t: `${fsPl(x.vals.filter(q => q.ok).length, "série")} de ${nm(x.id)}`, s: "Je les ai faites", vals: x.vals.filter(q => q.ok) });
    else { const m = x.miss - ((w.extra && w.extra[x.id]) || 0); if (m > 0) L.push({ key: key("keep", x), k: "keep", i: x.i, id: x.id, n: m, all: !fsWork(e), t: nm(x.id), s: "Garder pour la prochaine fois" }); } });
  (r ? r.changes : []).forEach((c, i) => { const l = (r.lines || [])[i] || {}, t = c.k === "add" ? `${nm(c.id)}, ajouté` : c.k === "rm" ? `${nm(c.id)}, retiré` : c.k === "swap" ? `${nm(c.from)} remplacé par ${nm(c.id)}` : c.k === "order" ? "Nouvel ordre des exercices" : l.text || "";
    if (t && l.key) L.push({ key: "ch:" + l.key, k: "ch", ch: l.key, id: c.k === "sets" ? c.to : c.k === "order" || c.k === "ss" ? null : c.id, t, s: "Garder pour les prochaines fois" }); });
  return L;
}

// ---------- « Terminer » : enregistrer tout de suite ----------
// at : l'heure de fin choisie (séance oubliée). Rien n'est gardé ni compté sans qu'on le demande : le programme ne change pas.
function fsGo(at) {
  const w = liveWorkout(); if (!w) return false; const id = w._id, J = { before: {}, draft: clone(S.draft || {}), id, repos: fsRepos() }, U = uncheckedInfo(), r = liveChanges(), lines = fsLines(w, U, r);
  S.sheet = null; renderSheet(); koGarde(KO.cur || koGarde.c()); koHide(); fsJ = J;
  try { finishLive(false, "rm"); if (at) fsEndAt(id, at); } finally { fsJ = null; }
  const o = Store.get(id); if (!o || o.live) return false; fsMark(J);
  if (S.fin && S.fin.id === id && S.tab === "fin") { // le bilan (finvue.js) : la carte déjà ouverte, « Annuler » 10 secondes, « Ce qu'il restait » fermé
    ckOpen(id); Object.assign(S.fin, { J, lines, on: {}, open: false, end: o.end, undo: Date.now() + FS.undoMs }); S.pt = { id, from: "fin", i: 0, y: 0 }; render(); window.scrollTo(0, 0); fsNew = performance.now();
  } else render(); // séance d'un jour passé notée après coup : pas de bilan imposé, comme avant
  return true;
}
// un double toucher sur « Terminer » : le 2e tombe sur le bilan, qui vient de s'afficher au même endroit (« Annuler », « Partager »…).
// Le bilan n'écoute donc rien pendant ses 600 premières millisecondes ; la séance, elle, est déjà enregistrée.
let fsNew = -1e9;
document.addEventListener("click", ev => { if (S.tab === "fin" && performance.now() - fsNew < 600) { ev.stopPropagation(); ev.preventDefault(); } }, true);
function fsEndAt(id, at) { const o = clone(Store.get(id)); if (!o || o.live) return; o.end = at; (o.pauses || []).forEach(p => { if (!p.b || p.b > at) p.b = Math.max(p.a, at); }); Store.set(id, o); }
// une case de « Ce qu'il restait » a changé : on revient à l'état d'avant « Terminer », puis la fin est rejouée avec les cases cochées.
// Même identifiant, même heure de fin : toujours une seule séance. Les règles restent celles de finishLive.
// L'autre appareil a changé la séance finie (ou le programme) pendant le bilan : la rejouer remettrait notre ancienne copie par-dessus.
// On compare donc à ce que NOTRE fin a écrit (ordre des clés ignoré : la synchro peut le changer) ; différent = on ne touche à rien.
const fsSig = v => (Array.isArray(v) ? `[${v.map(fsSig)}]` : v && typeof v === "object" ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => k + ":" + fsSig(v[k]))}}` : JSON.stringify(v) || "null");
const fsMark = J => { J.after = {}; [J.id, "program"].forEach(k => { if (k in J.before) J.after[k] = fsSig(Store.docs[k]); }); };
const fsMoved = J => !!J.after && Object.keys(J.after).some(k => fsSig(Store.docs[k]) !== J.after[k]);
function fsReplay() {
  const f = S.fin, J = f && f.J; if (!J) return; const on = f.on || {}, L = f.lines || [], y = window.scrollY;
  fsJ = J;
  try {
    fsRestore(J); if (!liveWorkout() || liveWorkout()._id !== f.id) return;
    const D = L.filter(l => l.k === "done" && on[l.key]); // « je les ai faites » : comptées, avec les valeurs affichées
    if (D.length) updW(o => D.forEach(l => { const e = o.ex[l.i]; if (!e || e.id !== l.id) return; l.vals.forEach(q => e.sets.push(uncheckedSet(q, f.end))); }));
    const K = L.filter(l => l.k === "ch" && on[l.key]).map(l => l.ch), C = {}, G = []; L.forEach(l => { if (l.k !== "keep" || !on[l.key]) return; if (l.all) G.push({ id: l.id, n: l.n }); else C[l.id] = l.n; }); // exercice entier : proposé le lendemain (pendant.js) ; quelques séries : elles s'ajoutent à la prochaine séance du même nom
    finishLive(K.length ? K : false, "rm");
    const o = clone(Store.get(f.id)); if (o && !o.live) { o.end = f.end; (o.pauses || []).forEach(p => { if (p.b > f.end) p.b = Math.max(p.a, f.end); }); if (Object.keys(C).length) o.carryOut = C; else delete o.carryOut; if (G.length) o.kept = { ex: G }; else delete o.kept; Store.set(f.id, o); }
  } finally { fsJ = null; }
  fsMark(J); ckOpen(f.id); S.fin = Object.assign(S.fin && S.fin.id === f.id ? S.fin : {}, f, { msg: (S.fin || f).msg || "" });
  if (f.x) { render(); return; } // appli iPhone : son propre écran (FSX), la page web ne bouge pas
  S.tab = "fin"; S.sheet = null; render(); window.scrollTo(0, y);
}

// ---------- les deux petites fenêtres ----------
function fsLeftSheet() {
  const w = liveWorkout(); if (!w) return ""; const n = fsLeft(w);
  return `<div class="fsq" data-u="muscu">${fsImg("content", "fsk")}<h2>On s'arrête là ?</h2><p>Il reste ${fsPl(n, "exercice")}.</p>
    <button class="fsmain" data-act="fsGo">Terminer</button>${w.ten ? "" : `<button class="fssec" data-act="pdTen">Finir en 10 minutes</button>`}<button class="fslink" data-act="closeSheet">Continuer la séance</button></div>`;
}
function fsEarlySheet() {
  const w = liveWorkout(); if (!w) return ""; const m = Math.floor(wDurMs(w) / 60000);
  return `<div class="fsq fsl" data-u="muscu"><h2>Déjà fini ?</h2><p>${m < 1 ? "Tu viens de commencer." : `Tu as commencé il y a ${fsPl(m, "minute")}.`}</p>
    <button class="fsmain" data-act="closeSheet">Continuer la séance</button><div class="fsrow"><button class="fslink" data-act="fsGo">Terminer quand même</button><button class="fslink fsdel" data-act="fsDrop">Effacer</button></div></div>`;
}
// « Effacer » : tout de suite, sans deuxième fenêtre ; un message avec « Annuler » pendant 5 secondes
let fsDropT = 0, fsDropped = null;
function fsDrop0() {
  const w = liveWorkout(); if (!w) return false; fsDropped = { id: w._id, doc: clone(w), draft: clone(S.draft || {}) };
  S.chrono = null; clearInterval(window._chr); restStop(); koHide(); Store.del(w._id); S.draft = {}; S.sheet = null; renderSheet(); render(); return true;
}
function fsBack0() { const d = fsDropped; fsDropped = null; clearTimeout(fsDropT); if (!d || liveWorkout() || Store.get(d.id)) return false; Store.set(d.id, d.doc); S.draft = d.draft; return true; }
function fsDrop() {
  if (!fsDrop0()) return;
  $$(".toast").forEach(x => x.remove()); clearTimeout(fsDropT); const t = document.createElement("div"); t.className = "toast htoast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>Séance effacée</span><button data-act="fsBack">Annuler</button>`; document.body.appendChild(t); fsDropT = setTimeout(() => { t.remove(); fsDropped = null; }, 5000);
}

// ---------- le bilan : « Annuler », « Ce qu'il restait » ----------
const FS_OK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FS_CHEV = '<svg class="frchev" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fsUndoOn = () => !!(S.fin && S.fin.J && S.fin.undo && Date.now() < S.fin.undo);
function fsUndoHTML() {
  if (S.fin && Store.full) return `<div class="fundo" role="alert"><span class="grow"><b>Pas encore enregistrée</b><small>Le stockage de l'appareil est plein. Fais de la place, puis réessaie.</small></span><button data-act="fsRetry">Réessayer</button></div>`; // jamais « enregistrée » si l'écriture a échoué
  if (!fsUndoOn()) return ""; const left = S.fin.undo - Date.now();
  return `<div class="fundo" role="status"><span class="fuok">${FS_OK}</span><b class="grow">Séance enregistrée</b><button data-act="finUndo">Annuler</button><i style="animation-duration:${FS.undoMs}ms;animation-delay:-${FS.undoMs - left}ms"></i></div>`;
}
let fsUndoT = 0;
function fsUndoArm() { clearTimeout(fsUndoT); if (fsUndoOn()) fsUndoT = setTimeout(fsUndoOff, S.fin.undo - Date.now() + 30); }
// le repos qui tournait quand on a touché « Terminer » : « Annuler » le fait repartir, à l'heure où il devait finir
const fsRepos = () => (typeof REST === "object" && REST.iv && REST.end > Date.now() ? { exId: REST.exId, total: REST.total, end: REST.end } : null);
function fsReposBack(p) { if (!p || p.end <= Date.now()) return; Object.assign(REST, p, { done: false }); clearInterval(REST.iv); REST.iv = setInterval(restTick, 250); restTick(); }
// « Annuler » n'est plus proposé : 10 secondes passées, « Partager », « Terminé » ou appli quittée
function fsUndoOff() { clearTimeout(fsUndoT); if (S.fin) S.fin.undo = 0; if (!Store.full) $$(".fundo").forEach(x => x.remove()); }
function fsRestHTML() {
  const f = S.fin, L = f && f.J && finResteOn() ? f.lines || [] : []; if (!L.length) return ""; const th = id => (id && typeof svThumb === "function" ? `<span class="svth">${svThumb(id, exImgOf(id))}</span>` : `<span class="svth frno" aria-hidden="true"></span>`);
  return `<button class="frhead" data-act="frOpen" aria-expanded="${!!f.open}"><b class="grow">Ce qu'il restait</b><span class="frn">${L.length}</span>${FS_CHEV}</button>
    ${f.open ? L.map(l => { const on = !!(f.on || {})[l.key]; return `<button class="frl" role="checkbox" aria-checked="${on}" data-act="frTog" data-v="${esc(l.key)}">${th(l.id)}<span class="grow"><b>${esc(l.t)}</b><span>${esc(l.s)}</span></span><i class="${on ? "on" : ""}" aria-hidden="true">${on ? FS_OK : ""}</i></button>`; }).join("") : ""}`;
}
// ---------- pendant la séance : « Tout est fait » et le personnage qui voit l'oubli ----------
function fsDoneHTML(w) { const d = fsAllDone(w); return d ? `<div class="sdone" role="status"><span class="grow"><b>Tout est fait</b><span>${d.n} séries sur ${d.p}</span></span><button data-act="svFinish">Terminer</button></div>` : ""; }
// messages du bas empilés, jamais l'un sur l'autre : repos ou chrono, « Annuler », le personnage et « Cocher », puis le petit message (record).
// Replacés tant qu'il y en a un : « Annuler » peut arriver après le rappel, et la barre de repos bouge quand une fenêtre s'ouvre ou se ferme.
let fsStT = 0;
function fsStack() {
  clearTimeout(fsStT); const ko = document.querySelector(".koubli"), un = document.getElementById("svUndo"), to = document.querySelector(".toast"); if (!ko && !un) { if (to && to.dataset.st) { to.style.bottom = ""; delete to.dataset.st; } return; }
  fsStT = setTimeout(fsStack, 150); if (S.sheet) return; const H = window.innerHeight, pad = document.querySelector(".svpad"), hd = document.querySelector(".svhdr"); let att = false;
  const at = L => { const T = L.filter(Boolean).map(x => x.getBoundingClientRect()).filter(r => r.height && r.bottom > 0 && r.top < H).map(r => r.top); return T.length ? Math.round(H - Math.min(...T) + 8) + "px" : ""; }, put = (x, v) => { if (x.style.bottom !== v) x.style.bottom = v; };
  if (ko) { put(ko, at([document.getElementById("restBar"), document.getElementById("chronoBar"), un, pad]));
    // clavier ouvert sur un petit écran : pas la place au-dessus, sous l'en-tête (« Terminer » y est). « Cocher » attend que le clavier se ferme ; ses 8 secondes partent là
    att = !!pad && ((H <= 700 && !!document.querySelector(".restbar")) || H - (parseFloat(ko.style.bottom) || 0) - ko.offsetHeight < (hd ? hd.getBoundingClientRect().bottom : 0)); // barre de repos sur une ligne (écran de 700 points ou moins, theme.css) : il cacherait la ligne qu'on remplit
    if (att) { ko.dataset.wait = 1; ko.style.visibility = "hidden"; clearTimeout(KO.t); } else if (ko.dataset.wait) { const c = KO.cur, i = koEncore(c); koHide(); if (i < 0) koGarde(c); else koShow(i); return; } } // relu : des séries ont pu être cochées entre-temps
  if (to && S.tab === "workout") { const v = at([att ? null : ko, un]); put(to, pad && H - (parseFloat(v) || 0) - to.offsetHeight < 0 ? "" : v); to.dataset.st = 1; }
}
const KO = { cur: null, t: 0, parti: null };
// L'exercice du rappel, retrouvé par lui-même et jamais par sa place : il a pu être déplacé, remis à plus tard ou retiré entre-temps.
// T : l'heure de ses séries cochées, ce qui reconnaît le bon quand le même exercice est deux fois dans la séance. Plus aucune de ces séries : -1, rien à demander
const koT = e => { const L = (e && e.sets) || [], W = L.filter(s => !s.wu); return (W.length ? W : L).map(s => s.t).filter(Boolean); };
function koFind(c) {
  const w = liveWorkout(), ok = (e, k) => e.id === c.id && !e.hidden && !e.put && !e.dropped && !e.swapped && (c.T && c.T.length ? (e.sets || []).some(s => c.T.includes(s.t)) : k === c.i);
  return w && c ? w.ex.findIndex(ok) : -1;
}
// relu après l'attente : seulement s'il est toujours avant un exercice commencé (repoussé après, il n'est plus oublié)
const koEncore = c => { const j = koFind(c), w = liveWorkout(); return j >= 0 && w.ex.slice(j + 1).some(e => (e.sets || []).length) ? j : -1; };
// « Annuler » (« Faire plus tard », « Terminer »…) rend aussi le rappel que ce geste avait fait partir, pendant 20 secondes. Relu : rien à cocher, rien à dire
function koGarde(c) { if (c) KO.parti = { c, at: Date.now() }; }
koGarde.c = () => (KO.parti && Date.now() - KO.parti.at < 20000 ? KO.parti.c : null);
function koRevient() { const c = koGarde.c(); KO.parti = null; if (!c || KO.cur) return; const j = koEncore(c); if (j >= 0) koShow(j); }
// ses 8 secondes sont passées : gardé pour « Annuler » s'il était caché par une fenêtre, ou si son exercice vient d'être repoussé
function koFin() { if (KO.cur && (S.sheet || koEncore(KO.cur) < 0)) koGarde(KO.cur); koHide(); }
function koHide() { clearTimeout(KO.t); KO.cur = null; $$(".koubli").forEach(x => x.remove()); }
const koNums = (a, n) => { const L = Array.from({ length: n }, (_, k) => a + k + 1); return L.length > 1 ? `Séries ${L.slice(0, -1).join(", ")} et ${L[L.length - 1]} faites\u00a0?` : `Série ${L[0]} faite\u00a0?`; };
// On passe à l'exercice suivant en laissant des séries vides (repéré par seancetab.js, une fois par exercice) : le personnage le dit, avec
// « Cocher ». Il remplace l'ancienne fenêtre « N séries pas faites » (01/12) : plus de fenêtre, il part tout seul.
// ce qu'il a vu dans l'exercice j : des séries prévues, avec leurs valeurs, pas cochées
function koSee(j) { const w = liveWorkout(), U = w && w.ex[j] ? uncheckedInfo() : null, x = U && U.items.find(z => z.i === j), n = x ? x.vals.filter(q => q.ok).length : 0; return n ? { w, x, n } : null; }
// tout a été coché à la main : « Cocher » n'a plus rien à cocher, il part tout de suite
const koVide = () => { const j = koFind(KO.cur); return j >= 0 && !koSee(j); };
function koShow(j) {
  if (inExpo() || S.tab !== "workout") return; const see = koSee(j); if (!see) return; const { w, x, n } = see;
  koHide(); KO.cur = { i: j, id: x.id, T: koT(w.ex[j]) };
  const el = document.createElement("div"); el.className = "koubli"; el.dataset.i = String(j); el.setAttribute("role", "status");
  el.innerHTML = `${fsImg("content", "kok")}<div class="kob"><span class="grow"><b>${koNums(fsWork(w.ex[j]), n)}</b><span>${esc(getEx(x.id).name)}</span></span><button data-act="koOk">Cocher</button></div>`;
  document.body.appendChild(el); KO.t = setTimeout(koFin, FS.askMs); fsStack(); // il part tout seul
}
// faute de frappe (décision 7 du 18/12) : un chiffre énorme n'est jamais noté sans « C'est bon ? », même par un raccourci (« Cocher », « Je les ai faites »)
function fsBig(w, i, vals) {
  const e = w && w.ex[i]; if (!e) return null; const mt = mtOf(e.id), p = svPrior(w, e);
  for (const q of vals || []) { const a = SVR.canLog(q, mt) ? SVR.bigAsk(q, mt, p) : null; if (a) return { a, i, id: e.id, name: getEx(e.id).name }; } return null;
}
// b.key : une case du bilan (« Annuler » la laisse vide) ; sinon « Cocher » (« Corriger » ouvre la case à reprendre)
const fsBigSheet = () => { const b = S.fsBig; if (!b) return "";
  return `<div data-u="muscu"><h2 style="margin:0 0 4px">C'est bon ?</h2><p class="sm" style="margin:0 0 2px"><b>${esc(b.name)}</b></p><p class="sm mut" style="margin:0 0 14px">${esc(SVR.bigMsg(b.a, svWTxt))}</p>
    <div class="row" style="gap:8px"><button class="sec grow" data-act="fsBigNo">${b.key ? "Annuler" : "Corriger"}</button><button class="grow" data-act="fsBigOk">Oui, c'est bon</button></div></div>`; };
// une case de « Ce qu'il restait » : cochée ou décochée. Chiffre énorme pas confirmé : rien ne change, on rend la question à poser
function fsTogKey(key, okd) {
  const f = S.fin, l = (f.lines || []).find(x => x.key === key); f.on = f.on || {};
  if (fsMoved(f.J)) { f.lines = []; f.moved = true; f.undo = 0; if (!f.x) { render(); toast("Séance changée sur un autre appareil : on garde ces changements."); } return null; }
  if (f.on[key]) delete f.on[key]; else { const b = !okd && l && l.k === "done" ? fsBig(Store.get(f.id), l.i, l.vals) : null; if (b) return b; f.on[key] = true; }
  fsReplay(); return null;
}
function koOk(okd) {
  const c = KO.cur, w = liveWorkout(), j = c ? koFind(c) : -1, U = j >= 0 && uncheckedInfo(), x = U && U.items.find(z => z.i === j); koHide(); if (!x) return null;
  const big = okd ? null : fsBig(w, x.i, x.vals.filter(q => q.ok)); if (big) return big;
  let n = 0; const reste = SVR.pendOf(svL(() => svRowsOf(svEx(w, x.i)))().filter(r => r.logged || r.kind === "w" || !(x.vals[n++] || {}).ok));
  updW(o => { const e = o.ex[x.i]; if (!e) return; x.vals.forEach(q => { if (q.ok) e.sets.push(uncheckedSet(q, Date.now())); });
    e.pend = reste; }); // seulement les lignes pas cochées ; une liste vide reste écrite : sinon une ligne retirée, ou une série changée de type, ferait revenir une ligne
  render(); return null;
}

// ---------- « Séance oubliée ? » ----------
const foHM = t => { const d = new Date(t); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`; };
const foLast = w => { const t = sxLastSet(w); return w.paused ? Math.min(t, w.paused) : t; };
function foSheet() {
  const w = liveWorkout(); if (!w) return ""; const t = foLast(w), d = new Date(t), v = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `<div class="fsq fsl" data-u="muscu"><h2>Séance oubliée ?</h2><p>Ta dernière série date de ${foHM(t)}. Depuis, plus rien.</p>
    ${S.foEdit ? `<label class="foat" for="foAt"><span>Fin de la séance</span><input type="time" id="foAt" value="${v}"></label><button class="fsmain" data-act="foSet">Terminer à cette heure</button><button class="fslink" data-act="foStill">Je m'entraîne encore</button>`
      : `<button class="fsmain" data-act="foEnd">Terminer à ${foHM(t)}</button><div class="fsrow"><button class="fslink" data-act="foTime">Changer l'heure</button><button class="fslink" data-act="foStill">Je m'entraîne encore</button></div>`}</div>`;
}
// au retour dans l'appli : 3 h sans série (comme la notification). Jamais par-dessus une autre fenêtre.
function foCheck() {
  const w = liveWorkout(); if (!w || inExpo() || S.sheet || !Store.loaded) return false; if (w.dev && typeof devId === "function" && w.dev !== devId()) return false; // en cours sur un autre appareil
  if (!(w.ex || []).some(e => (e.sets || []).length) || sxAutoClose(w, Date.now(), FS.forgotH) == null) return false;
  S.foEdit = false; openSheet(foSheet); return true;
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (fsUndoOn()) fsUndoOff(); } else setTimeout(foCheck, 400); });
window.addEventListener("pagehide", () => { if (S.fin) S.fin.undo = 0; });
setTimeout(foCheck, 1200);

// ---------- l'accueil, le reste de la journée : « …, c'est fait ! » ----------
function cfW() { const k = todayKey(); return workouts().find(w => !w.live && !w.imp && !w.fixSeen && w.end && dateKey(new Date(w.end)) === k && (w.ex || []).some(e => (e.sets || []).length)) || null; }
function cfHTML() {
  const w = cfW(); if (!w) return ""; const N = mfNums(w);
  return `<div class="cfait" data-u="muscu">${fsImg("content", "cfk")}<div class="grow"><b>${esc(seaVu(w.name || "Séance"))}, c'est fait !</b><span>${fsPl(N.sets, "série")}, ${fmtDurMin(sxDurMs(w, w.end))}</span><button class="cfgo" data-act="cfFix" data-v="${esc(w._id)}">Corriger</button></div>
    <button class="cfx" data-act="cfClose" data-v="${esc(w._id)}" aria-label="Fermer">✕</button></div>`;
}

// ---------- actions ----------
Object.assign(ACT, {
  // « Terminer » : au plus une fenêtre. Tout au début : « Déjà fini ? ». S'il reste des exercices : « On s'arrête là ? ». Sinon, tout droit au bilan.
  finishAsk: () => { const w = liveWorkout(); if (!w) return; if (fsEarly(w)) openSheet(fsEarlySheet); else if (fsLeft(w)) openSheet(fsLeftSheet); else fsGo(); },
  fsGo: () => { fsGo(); }, // un double toucher ne finit qu'une fois : au 2e, il n'y a plus de séance en cours
  fsDrop: () => fsDrop(),
  fsBack: () => { $$(".htoast").forEach(x => x.remove()); if (!fsBack0()) return; S.tab = "workout"; render(); },
  finUndo: () => { // la séance reprend où elle était ; tout ce que la fin avait changé revient en arrière, sans doublon
    const f = S.fin; if (!f || !f.J || !fsUndoOn() || liveWorkout()) return; clearTimeout(fsUndoT); svnClavier(); fsRestore(f.J);
    S.draft = f.J.draft; S.fin = null; S.pt = null; S.sheet = null; S.tab = "workout"; render(); window.scrollTo(0, 0); fsReposBack(f.J.repos); koRevient(); toast("La séance continue"); },
  frOpen: () => { if (!S.fin) return; S.fin.open = !S.fin.open; render(); },
  fsRetry: () => { if (!Store.persist()) return toast("Toujours pas de place sur l'appareil."); render(); toast("Séance enregistrée"); },
  frTog: el => { const f = S.fin; if (!f || !f.J) return; const k = el.dataset.v, b = fsTogKey(k); if (b) { S.fsBig = Object.assign(b, { key: k }); openSheet(fsBigSheet); } },
  koOk: () => { const b = koOk(); if (b) { S.fsBig = b; openSheet(fsBigSheet); } },
  fsBigNo: () => { const b = S.fsBig; S.fsBig = null; closeSheet(); if (!b || b.key) return; const at = svRows(b.i).findIndex(r => !r.logged && r.kind !== "w" && r.vals[b.a.f] === b.a.v); if (at >= 0) svOpenCell(b.i, at, b.a.f); },
  fsBigOk: () => { const b = S.fsBig; S.fsBig = null; closeSheet(); if (!b) return; if (b.key) { if (S.fin && S.fin.J) fsTogKey(b.key, true); } else { KO.cur = { i: b.i, id: b.id }; koOk(true); } },
  foEnd: () => { const w = liveWorkout(); if (w) fsGo(foLast(w)); },
  foTime: () => { S.foEdit = true; renderSheet(); },
  foSet: () => { const w = liveWorkout(), v = String(($("#foAt") || {}).value || "").split(":"); if (!w || v.length < 2) return; const last = foLast(w), d = new Date(last); d.setHours(+v[0], +v[1], 0, 0);
    let t = d.getTime(); if (t < last - 60000 && t + 864e5 <= Date.now() + 60000) t += 864e5; /* passé minuit ; sinon trop tôt : l'heure de la dernière série */ fsGo(Math.min(Date.now(), Math.max(last, t))); },
  foStill: () => { updW(o => { o.touch = Date.now(); }); closeSheet(); render(); },
  cfFix: el => mfOpen(el.dataset.v),
  cfClose: el => { const w = Store.get(el.dataset.v); if (w) Store.set(el.dataset.v, Object.assign(clone(w), { fixSeen: true })); render(); }
});

// ---------- le pont de l'appli iPhone / Android (mobile/src/data/bridge.ts) ----------
// Mêmes règles, mêmes écritures : les écrans sont ceux de l'appli, le moteur reste ici. Rien n'est dessiné dans la page web.
const FSX = {
  // quelle fenêtre avant de finir : « Déjà fini ? » (early), « On s'arrête là ? » (left) ou aucune (go)
  ask() { const w = liveWorkout(); if (!w) return null; const n = fsLeft(w); return { k: fsEarly(w) ? "early" : n ? "left" : "go", n, min: Math.floor(wDurMs(w) / 60000), name: w.name || "" }; },
  state() { const f = S.fin, o = f && Store.get(f.id); if (!f || !f.x || !o || o.live) return null;
    return { ok: true, id: f.id, past: !!f.past, kcal: typeof workoutKcal === "function" ? Math.round(workoutKcal(o)) : null, undoMs: fsUndoOn() ? f.undo - Date.now() : 0, full: !!Store.full, moved: !!f.moved,
      lines: (finResteOn() ? f.lines || [] : []).map(l => ({ key: l.key, k: l.k, id: l.id || null, img: l.id && exImgOf(l.id) ? exImg(exImgOf(l.id), 0) : null, t: l.t, s: l.s, on: !!(f.on || {})[l.key] })) }; },
  // « Terminer » : enregistrée tout de suite. at : l'heure de fin choisie (séance oubliée)
  go(at) {
    const w = liveWorkout(); if (!w) return null; const id = w._id, past = !!w.past, J = { before: {}, draft: clone(S.draft || {}), id }, U = uncheckedInfo(), r = liveChanges(), lines = fsLines(w, U, r);
    koHide(); fsJ = J; try { finishLive(false, "rm"); if (at) fsEndAt(id, at); } finally { fsJ = null; }
    const o = Store.get(id); if (!o || o.live) return { ok: !liveWorkout(), id: null, past, kcal: null, undoMs: 0, lines: [] }; // séance vide : pas gardée, comme avant
    fsMark(J); S.fin = { id, J, lines, on: {}, open: false, end: o.end, undo: past ? 0 : Date.now() + FS.undoMs, x: true, past, msg: "" }; return FSX.state();
  },
  // une case de « Ce qu'il restait ». big : chiffre énorme, rien n'est coché tant que l'appli n'a pas reposé la question (ok)
  tog(key, ok) { const f = S.fin; if (!f || !f.x || !f.J || !(f.lines || []).some(l => l.key === key)) return FSX.state(); const big = fsTogKey(key, ok); return big ? Object.assign(FSX.state(), { big }) : FSX.state(); },
  // « Annuler » : la séance reprend ; la carte rangée par l'appli après la fin repart aussi (la même reviendra)
  undo() { const f = S.fin; if (!f || !f.x || !f.J || !fsUndoOn() || liveWorkout()) return false; fsRestore(f.J);
    if (!("card-" + f.id in f.J.before) && Store.get("card-" + f.id)) Store.del("card-" + f.id);
    S.draft = f.J.draft; S.fin = null; render(); return !!liveWorkout(); },
  // « Partager », « Terminé », appli quittée : plus d'« Annuler » ; « Terminé » : plus rien à cocher non plus
  lock() { if (S.fin && S.fin.x) S.fin.undo = 0; return true; },
  close() { if (S.fin && S.fin.x) S.fin = null; return true; },
  // stockage plein : on réessaie d'écrire ; vrai = enregistrée
  retry() { return Store.persist(); },
  drop() { return fsDrop0(); },
  back() { const ok = fsBack0(); if (ok) render(); return ok; },
  // 3 h sans série : l'heure de la dernière série, sinon rien
  forgot() { const w = liveWorkout(); if (!w || (w.dev && typeof devId === "function" && w.dev !== devId())) return null;
    if (!(w.ex || []).some(e => (e.sets || []).length) || sxAutoClose(w, Date.now(), FS.forgotH) == null) return null; return { t: foLast(w), name: w.name || "" }; },
  still() { if (!liveWorkout()) return false; updW(o => { o.touch = Date.now(); }); return true; },
  // le personnage : les séries oubliées de l'exercice j (numéros à dire), puis « Cocher »
  again(c) { return this.miss(koEncore(c)); }, // relu après une attente : le même exercice, où qu'il soit maintenant
  miss(j) { const see = koSee(j); if (!see) return null; const a = fsWork(see.w.ex[j]); return { i: j, id: see.x.id, T: koT(see.w.ex[j]), name: getEx(see.x.id).name, nums: Array.from({ length: see.n }, (_, k) => a + k + 1) }; },
  tick(j, id, ok, T) { KO.cur = { i: j, id, T }; const big = koOk(ok); return big ? { big } : true; },
  allDone() { return fsAllDone(liveWorkout()); }
};

// ---------- branchements ----------
(function () {
  const lv0 = svLiveHTML; svLiveHTML = function (w) { return lv0.apply(this, arguments) + fsDoneHTML(w); };
  const su0 = svUndoShow, to0 = toast; svUndoShow = function () { const r = su0.apply(this, arguments); fsStack(); return r; }; toast = function () { const r = to0.apply(this, arguments); fsStack(); return r; };
  svAskMissing = koShow; // séries vides de l'exercice d'avant : le personnage, plus la fenêtre
  const hs0 = homeSeaHTML; homeSeaHTML = function () { return cfHTML() + hs0.apply(this, arguments); };
  // le bilan garde l'habillage de la séance ; « Annuler » se réarme à chaque dessin ; l'image à partager est préparée d'avance
  const r0 = render; render = function () {
    const r = r0.apply(this, arguments); if (S.tab === "fin") { document.body.classList.add("svlook"); fsUndoArm(); if (S.pt && S.pt.from === "fin") setTimeout(() => { if (S.tab === "fin" && S.pt) ptImage().catch(() => {}); }, 350); }
    if (KO.cur && (S.tab !== "workout" || koVide())) koHide(); return r; };
})();
