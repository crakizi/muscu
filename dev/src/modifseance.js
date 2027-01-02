// ===================== MODIFIER UNE SÉANCE TERMINÉE (23/12, façon 2 choisie par Vuthy : un bouton « Modifier ») =====================
// Deux écrans, ouverts depuis l'historique, le calendrier et l'Accueil :
//  · « histw » : la séance en lecture (« Modifier », ⋯ « Supprimer la séance ») ; toucher une série ouvre la modification sur sa case ;
//  · « modif » : tout se change (nom, note, jour, heure, durée, séries, exercices) sur un BROUILLON (S.mf.w) ; rien n'est écrit avant
//    « Enregistrer ». Le brouillon est gardé sur l'appareil seulement (localStorage « muscu_modif » : ni synchro, ni sauvegarde).
// Le tableau, le pavé et les types de série sont ceux de la séance en cours (seancetab.js : svW / svUp visent le brouillon quand « modif »
// est ouvert). La séance en cours, son chrono et son repos ne bougent jamais.
// Ce qui dépend de la séance est recalculé depuis elle ; ce qui est gardé à la fin d'une séance est corrigé dans mfWrite
// (tableau complet : docs/domaines/muscu.md, « Modifier une séance terminée »).
// Champs ajoutés au document d'une séance : fix (date de la correction), start0 (date d'origine d'une séance importée), ses (nom de la
// séance du programme quand on lui a donné un autre nom ; lu par wSes, core.js).
const MF_KEY = "muscu_modif";
let mfMem = {};
const mfAll = () => { try { const o = JSON.parse(localStorage.getItem(MF_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return mfMem; } };
const mfPut = o => { mfMem = o; try { if (Object.keys(o).length) localStorage.setItem(MF_KEY, JSON.stringify(o)); else localStorage.removeItem(MF_KEY); } catch (e) { /* stockage plein ou bloqué : gardé en mémoire */ } };
const mfDraft = id => { const d = mfAll()[id]; return d && d.w && Array.isArray(d.w.ex) && Store.get(id) ? d : null; };
const mfDrop = id => { const o = mfAll(); if (o[id]) { delete o[id]; mfPut(o); } };
let mfWaitHTML = () => "";
const mfPl = (n, un, pl) => `${n} ${n > 1 ? pl : un}`;
const mfName = id => (getEx(id) || {}).name || id;

// ---------- règles pures ----------
// ce qui compte pour savoir si quelque chose a changé (pas les champs de travail)
const mfSig = w => JSON.stringify([w.name || "", w.notes || "", w.start, w.end || 0, sxDurMs(w, w.end || w.start), (w.ex || []).map(e => [e.id, e.note || "", e.ss || "",
  (e.sets || []).map(s => [s.w ?? null, s.r ?? null, s.sec || 0, s.km || 0, s.rir ?? null, !!s.wu, s.k || "", s.rp || 0])])]);
// une copie de travail : pas de ligne « à faire », pas d'exercice caché ; odd = série déjà incomplète à l'origine (on n'embête pas avec elle)
function mfPrep(doc, id) {
  const w = clone(doc); w._id = id; delete w.pendV; w.ex = (w.ex || []).map(e => { const o = Object.assign({}, e, { pend: [], sets: (e.sets || []).map(s => Object.assign({}, s)) }); delete o.skip; delete o.hidden;
    const mt = mtOf(o.id); o.sets.forEach(s => { if (!SVR.canLog(s, mt)) s.odd = true; }); return o; });
  return w;
}
const mfKnown = w => !!(w.end && w.end > w.start && sxDurMs(w, w.end) >= 30000); // durée connue (importée sans durée : début = fin)
const mfMin = w => (mfKnown(w) ? Math.round(sxDurMs(w, w.end) / 60000) : 0);
// nouveau début et / ou nouvelle durée (en minutes ; null = pas changée). Les séries, les pauses et la fin suivent le début.
function mfMove(w, start, min) {
  const d = start - w.start;
  if (d) { w.start = start; if (w.end) w.end += d; (w.pauses || []).forEach(p => { if (p.a) p.a += d; if (p.b) p.b += d; }); (w.ex || []).forEach(e => (e.sets || []).forEach(s => { if (s.t) s.t += d; })); }
  if (min != null && min !== mfMin(w)) { w.end = w.start + min * 60000; delete w.cut; delete w.pauses; delete w.paused; }
  if (!w.end) w.end = w.start;
}
const mfHM = t => { const d = new Date(t); return `${d.getHours()} h ${pad(d.getMinutes())}`; };
function mfWhen(w) {
  const d = new Date(w.start), y = d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : "";
  const hm = w.imp && !d.getHours() && !d.getMinutes() ? "" : ` · ${mfHM(w.start)}`; // importée sans heure (rangée à 0 h) : rien d'inventé
  return `${fmtDay(dateKey(d))}${y}${hm} · ${mfKnown(w) ? fmtDurH(sxDurMs(w, w.end)) : "durée inconnue"}`;
}
// colonne RIR : seulement si ça se note (réglage du programme) ou s'il y en a déjà dans la séance ; jamais pour un temps ou une distance
const mfRir = (w, i) => { const mt = mtOf(w.ex[i].id); return mt !== "time" && mt !== "dist" && (!!progAdv().rir || w.ex.some(e => (e.sets || []).some(s => s.rir != null))); };
// superset d'un seul exercice : plus un superset
const mfSS = w => { const n = {}; w.ex.forEach(e => { if (e.ss) n[e.ss] = (n[e.ss] || 0) + 1; }); w.ex.forEach(e => { if (e.ss && n[e.ss] < 2) delete e.ss; }); };
// ce dont le tableau et le pavé ont besoin (svEx, sans conseil de charge ni « La dernière fois » : la séance est finie)
function mfEx(w, i) {
  const e = w.ex[i], x = getEx(e.id), eq = svEqOf(e.id), bk = typeof barOf === "function" ? barOf(e.id) : null, pr = profile();
  return { e, i, id: e.id, name: x.name, mt: mtOf(e.id), rr: repRange(e.id), sug: {}, prev: null, eq, sib: null, bw: bwNow(), bar: bk ? { kind: bk, kg: barKg(bk) } : null, wb: mtBarKg(e.id), barSup: mtBarSup(e.id), start: null, planK: null, planN: 0,
    step: svLb() ? UNI.STEP * U_LB : SVR.stepFor(eq, pr.increment || 2.5, +pr.plateMin || null), rest: 0, img: exImgOf(e.id), hint: "" };
}

// ---------- message du bas (plus long que toast, avec un bouton facultatif) ----------
let mfT = 0, mfUndoFn = null;
function mfToast(msg, undo) {
  $$(".toast").forEach(x => x.remove()); clearTimeout(mfT); mfUndoFn = undo || null;
  const t = document.createElement("div"); t.className = "toast htoast mftoast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg).replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»")}</span>${undo ? `<button data-act="mfUndo">Annuler</button>` : ""}`; document.body.appendChild(t);
  mfT = setTimeout(() => { t.remove(); mfUndoFn = null; }, undo ? 7000 : 6000);
  if (!undo) setTimeout(() => document.addEventListener("click", () => t.remove(), { once: true, capture: true })); // sans « Annuler » : le geste suivant l'efface (il cachait la fenêtre ouverte juste après)
}
const mfAsk = (title, text, a, b) => () => `<div data-u="muscu"><h2 style="margin:0 0 4px">${esc(title)}</h2>${text ? `<p class="sm mut" style="margin:0 0 14px">${esc(text)}</p>` : ""}
    <div class="row mfbtns" style="gap:8px">${a}${b}</div></div>`;
const mfB = (act, label, cls, extra) => `<button class="grow ${cls || ""}" data-act="${act}"${extra || ""}>${esc(label)}</button>`;

// ---------- lecture ----------
// tableau d'un exercice ; edit : cases du pavé, sinon simple lecture (toucher une ligne = « Modifier » sur cette case)
function mfTable(w, i, edit) {
  const X = mfEx(w, i), mt = X.mt, e = X.e, sets = e.sets || [], rows = svRowsOf(X, sets, []), cols = svCols(mt).concat(mfRir(w, i) ? [{ f: "rir", lab: "RIR" }] : []), st = edit ? S.mf.sv : null;
  if (!rows.length) return "";
  const cell = (row, c) => { const s = sets[row.idx]; if (c.f === "rir") return row.kind === "w" || s.rir == null ? "" : s.rir >= 4 ? "4+" : String(s.rir); return s[c.f] == null ? "" : svCellShow(row, c.f, c.pf); };
  const head = `<div class="svtr svthd mfr"><span class="svcn">SÉRIE</span>${cols.map(c => `<span class="svcv">${c.lab}</span>`).join("")}</div>`;
  return head + rows.map((row, k) => {
    const s = sets[row.idx], kl = SVR.kindSay(row), num = `<span class="svnum k-${row.kind}${SVR.TECH.some(x => x[0] === row.kind) ? " kt" : ""}">${esc(row.label)}</span>`;
    // vieille série notée en poids × reps sur un exercice en durée ou en distance : écrite en entier, comme avant
    const odd = (mt === "time" && !(+s.sec > 0)) || (mt === "dist" && !(+s.km > 0)), txt = odd && s.odd ? fmtSet(s, mt) : "";
    if (!edit) return `<button class="svtr svrow mfr mfread" data-act="mfCell" data-i="${i}" data-r="${k}" data-f="${cols[0].f}" aria-label="${esc(kl)} : ${esc(fmtSet(s, mt))}${row.kind !== "w" && s.rir != null ? `, RIR ${esc(s.rir)}` : ""}. Toucher pour corriger"><span class="svcn">${num}</span>${txt ? `<span class="svcv mfodd">${esc(txt)}</span>` : cols.map(c => `<span class="svcv" data-f="${c.f}">${esc(cell(row, c) || "–")}</span>`).join("")}</button>`;
    const on = st.focus && st.focus.i === i && st.focus.row === k;
    return `<div class="svrw" data-i="${i}" data-r="${k}"><div class="svtr svrow mfr"><button class="svcn" data-act="svNum" data-i="${i}" data-r="${k}" aria-label="${esc(kl)}. Changer le type ou retirer la série">${num}</button>
      ${cols.map(c => { const cOn = on && st.focus.field === c.f, t = cOn && st.pad && !st.pad.fresh ? st.pad.text : cell(row, c), off = c.f === "rir" && row.kind === "w";
        return `<button class="svcv" data-act="${c.f === "rir" ? "mfRirCell" : "svCell"}" data-i="${i}" data-r="${k}" data-f="${c.f}"${off ? " disabled" : ""} aria-label="${esc(kl)}, ${c.lab} : ${esc(t || "vide")}${off ? "" : ". Toucher pour changer"}"><span class="svbox typed ${cOn ? "on" : ""}">${esc(t || "–")}</span></button>`; }).join("")}</div>
      <button class="svdel" data-act="svDel" data-i="${i}" data-r="${k}" aria-label="Retirer la série ${esc(row.label)}" tabindex="-1">Retirer</button></div>`;
  }).join("");
}
const mfSSTag = e => (e.ss ? `<div class="sstag">⛓ Superset ${esc(e.ss)}</div>` : "");
function mfNums(w) { // mêmes règles qu'avant (échauffement compté selon le réglage)
  const T = crTotals((w.ex || []).map(e => ({ id: e.id, mt: mtOf(e.id), sets: statSets(e) }))); // un seul calcul avec les cartes à partager (cartes.js) ; l'aide d'un exercice assisté n'est plus comptée comme soulevée (24/12)
  return { sets: T.sets, vol: T.vol, kcal: r0(workoutKcal(w)) };
}
function mfDraftHTML(id) {
  return mfDraft(id) ? `<div class="card mfwait" role="status"><b>Tu avais commencé à modifier cette séance</b><div class="row" style="gap:8px;margin-top:10px"><button class="sec grow" data-act="mfForget" data-v="${esc(id)}">Oublier</button><button class="grow" data-act="mfEdit" data-v="${esc(id)}">Reprendre</button></div></div>` : "";
}
function mfReadHTML(id) {
  const doc = Store.get(id); if (!doc) return "";
  const w = mfPrep(doc, id), N = mfNums(doc), lb = svLb();
  const top = `<div class="mftop"><button class="mfback" data-act="mfBack">‹ ${S.hw && S.hw.from === "home" ? "Accueil" : "Historique"}</button><button class="mfgo" data-act="mfEdit" data-v="${esc(id)}">Modifier</button><button class="mfdots" data-act="mfMenu" data-v="${esc(id)}" aria-label="Autres actions" aria-haspopup="dialog">⋯</button></div>`;
  return `${top}<div class="mf" data-u="muscu"><h1 class="mfh">${esc(seaVu(doc.name || "Séance"))}${doc.imp ? ' <span class="imptag">importée</span>' : ""}</h1><div class="mut sm mfwhen">${esc(mfWhen(w))}</div>
    ${mfDraftHTML(id)}${svnHTML(id, S.snEdit === id)}${S.snEdit === id ? `<button class="finok snok" data-act="snOk">OK</button>` : ""}
    <div class="phero mfnums"><div><b>${N.sets}</b><span>série${N.sets > 1 ? "s" : ""}</span></div><div><b>${lb ? uWVol(N.vol).toLocaleString("fr-FR") : r0(N.vol).toLocaleString("fr-FR")}</b><span>${lb ? "lb soulevées" : "kg soulevés"}</span></div><div><b>≈ ${N.kcal}</b><span>kcal</span></div></div>
    ${w.ex.map((e, i) => `<div class="svblk ${e.ss ? "ss" : ""}">${mfSSTag(e)}<button class="mfname" data-act="ficheOpen" data-v="${esc(e.id)}" aria-label="${esc(mfName(e.id))} : ouvrir la fiche">${esc(mfName(e.id))}</button>${mfTable(w, i, false)}${e.note ? `<div class="svnoteex xs mut">✎ ${esc(e.note)}</div>` : ""}</div>`).join("")}
    ${doc.notes ? `<div class="svnote mfnote"><span class="xs mut">📝 Note de séance</span><span>${esc(doc.notes)}</span></div>` : ""}</div>`;
}
function viewHistW() {
  const id = S.hw && S.hw.id, doc = id && Store.get(id);
  if (!doc) { S.tab = "progress"; return viewProgress(); } // retirée entre-temps (synchro)
  return statusBanner() + mfReadHTML(id);
}
// ouvrir la séance (historique, calendrier, Accueil) : une page, avec le retour à l'endroit d'où l'on vient
function mfRead(id) {
  const w = Store.get(id); if (!w) return; if (w.live) { ACT.tab({ dataset: { v: "workout" } }); return; }
  if (S.tab !== "histw" && S.tab !== "modif") S.hw = { id, from: S.tab === "home" ? "home" : "progress", y: window.scrollY };
  else S.hw = Object.assign({ from: "progress", y: 0 }, S.hw, { id });
  S.snEdit = null; S.sheet = null; S.tab = "histw"; render(); window.scrollTo(0, 0);
}
function mfLeave() { const h = S.hw || {}; S.tab = h.from || "progress"; if (S.tab === "progress") { S.progTab = S.progTab || "seances"; } render(); window.scrollTo(0, h.y || 0); }

// ---------- modification ----------
function mfOpen(id, at) {
  const doc = Store.get(id); if (!doc || doc.live) return; const d = mfDraft(id), base = d ? d.base : JSON.stringify(doc);
  S.mf = { id, base, w: d ? Object.assign(d.w, { _id: id }) : mfPrep(doc, id), sig: mfSig(mfPrep(JSON.parse(base), id)), sv: { focus: null, pad: null, bubble: null }, ok: {}, big: {}, then: null };
  if (!S.hw || S.hw.id !== id) S.hw = { id, from: S.tab === "home" ? "home" : "progress", y: window.scrollY };
  S.svUndo = null; S.svBig = null; S.svType = null; S.sheet = null; S.tab = "modif"; render(); if (!at) { window.scrollTo(0, 0); return; }
  if (at.f === "rir") mfRirOpen(at.i, at.r); else svOpenCell(at.i, at.r, at.f);
}
// changer le brouillon : gardé tout de suite sur l'appareil (l'app peut être fermée), jamais dans les données de l'app
function mfUp(fn) {
  const m = S.mf; if (!m) return; fn(m.w); const all = mfAll(), id = m.id;
  if (mfSig(m.w) === m.sig) delete all[id]; else { const w = clone(m.w); delete w._id; all[id] = { w, base: m.base, at: Date.now() }; }
  mfPut(all); render();
}
const mfDirty = () => { const m = S.mf; return !!m && (mfSig(m.w) !== m.sig || !!(m.sv.pad && !m.sv.pad.fresh)); };
function mfRirOpen(i, row) { const st = S.mf.sv; if (st.focus) svCommit(); st.focus = { i, row, field: "rir" }; st.pad = { text: "", fresh: true }; render(); }
function mfPadHTML(w) {
  const st = S.mf.sv, f = st.focus; if (!f || f.field !== "rir") return svPadHTML(w);
  const rows = svRows(f.i), r = rows[f.row]; if (!r) return "";
  return `<div class="svpad" data-u="muscu" role="group" aria-label="Répétitions en réserve"><div class="svpadtop"><span>RIR · ${esc(SVR.kindName(r))}</span><span class="svplate">Reps que tu aurais encore pu faire</span></div>
    <div class="svrir mfrir">${[0, 1, 2, 3, 4].map(v => `<button class="${r.rir === v ? `on e${v}` : ""}" data-act="svRir" data-v="${v}" role="radio" aria-checked="${r.rir === v}" aria-label="${v === 4 ? "4 ou plus" : v} répétitions en réserve">${v === 4 ? "4+" : v}</button>`).join("")}</div>
    <button class="svkey go mfok" data-act="svPadClose">OK</button></div>`;
}
function mfCard(w, i) {
  const e = w.ex[i], n = mfName(e.id);
  return `<div class="svblk ${e.ss ? "ss" : ""}" data-mfex="${i}">${mfSSTag(e)}<div class="mfexh"><b class="mfname">${esc(n)}</b><button class="svdots" data-act="mfExMenu" data-i="${i}" aria-label="Options de ${esc(n)}" aria-haspopup="dialog">⋯</button></div>
    ${mfTable(w, i, true)}${e.note ? `<div class="svnoteex xs mut">✎ ${esc(e.note)}</div>` : ""}<button class="mfadd" data-act="mfAddRow" data-i="${i}" aria-label="Ajouter une série à ${esc(n)}">+ Ajouter une série</button></div>`;
}
function viewModif() {
  const m = S.mf; if (!m) { S.tab = "histw"; return viewHistW(); }
  const p = S._svL; S._svL = false; // dessiné aussi pendant un ✓ de la séance en cours (chrono) : ici, toujours le brouillon
  try {
    const w = m.w, on = mfDirty();
    return `<div class="svhdr mfhdr" data-u="muscu"><button class="mflink" data-act="mfCancel">Annuler</button><b>Modifier la séance</b><button class="mflink mfsave" data-act="mfSave"${on ? "" : " disabled"}>Enregistrer</button></div>
      <div class="mf mfedit" data-u="muscu"><button class="svline" data-act="mfNote" aria-haspopup="dialog"><b class="mfcut">${esc(seaVu(w.name || "Séance"))}</b><span>Nom et note ›</span></button>
      <button class="svline" data-act="mfWhen" aria-haspopup="dialog" aria-label="Date et durée : ${esc(mfWhen(w))}"><span class="grow mftxt">${esc(mfWhen(w))}</span><span>›</span></button>
      ${w.ex.map((e, i) => mfCard(w, i)).join("")}
      <button class="svaddex" data-act="mfAddEx">+ Ajouter un exercice</button>${m.sv.focus ? `<div style="height:400px" aria-hidden="true"></div>` : ""}</div>${mfPadHTML(w)}${svUndoHTML()}`;
  } finally { S._svL = p; }
}
// « C'est bon ? » : même question que pendant la séance, pour la case qu'on vient de taper (comparée aux autres séances et aux autres séries)
function mfBig(i, at, f) {
  const m = S.mf, e = m.w.ex[i], s = e && e.sets[at]; if (!s) return false; const mt = mtOf(e.id), key = `${i}:${at}:${f}:${s[f]}`; if (m.ok[key]) return false;
  const same = hjSame(e.id), others = m.w.ex.flatMap((x, k) => (same(x.id) ? (x.sets || []).filter((z, j) => !z.wu && !(k === i && j === at)) : [])), h = exerciseHistory(e.id, m.id, undefined, true).filter(x => x.sets.length);
  const p = h.length ? recordPrior(h.flatMap(x => x.sets)) : null, v = { [f]: s[f] }; if (f === "r" && s.rp) v.rp = s.rp;
  const big = SVR.bigAsk(v, mt, others.length ? recordPrior(others, p) : p); if (!big || big.f !== f) return false;
  S.svBig = m.big[key] = { i, at, a: big, key, id: e.id, v: s[f] }; S.sheet = svBigSheet; render(); return true;
}
// la question est-elle encore ouverte (pas répondue, et la case n'a pas changé depuis) ?
function mfBigWait() { const m = S.mf, b = Object.values(m.big).find(x => { const e = m.w.ex[x.i], s = e && e.id === x.id && e.sets[x.at]; return s && s[x.a.f] === x.v && !m.ok[x.key]; }); S.svBig = b || null; return !!b; }
function mfBigOk(b) { const m = S.mf, th = m.then; m.ok[b.key] = 1; m.then = null; render(); if (th) mfSave(); }

// ---------- nom et note, date et durée ----------
function mfNoteSheet() {
  const f = S.mf.nm; return `<div data-u="muscu"><h2 style="margin:0 0 10px">Nom et note</h2><label for="mfNm">Nom</label><input id="mfNm" maxlength="60" value="${esc(f.name)}" autocomplete="off" enterkeyhint="done">
    ${f.err ? `<p class="xs mferr" role="alert">${esc(f.err)}</p>` : ""}<label for="mfNt">Note de séance</label><textarea id="mfNt" rows="4" maxlength="2000" placeholder="Facultatif">${esc(f.notes)}</textarea><button style="width:100%;margin-top:12px" data-act="mfNoteOk">OK</button></div>`;
}
function mfWhenSheet() {
  const f = S.mf.dt; return `<div data-u="muscu"><h2 style="margin:0 0 10px">Date et durée</h2>
    <label class="mfrow" for="mfDay"><span>Jour</span><input type="date" id="mfDay" value="${esc(f.day)}" max="${todayKey()}"></label>
    <label class="mfrow" for="mfTime"><span>Début</span><input type="time" id="mfTime" value="${esc(f.time)}"></label>
    ${f.known ? `<div class="mfrow" role="group" aria-label="Durée"><span>Durée</span><span class="mfdur"><input id="mfH" inputmode="numeric" maxlength="2" value="${esc(f.h)}" aria-label="Heures"> h <input id="mfM" inputmode="numeric" maxlength="3" value="${esc(f.m)}" aria-label="Minutes"> min</span></div>`
      : `<div class="mfrow"><span>Durée inconnue</span><button class="ghost small" data-act="mfDurAdd">Ajouter une durée</button></div>`}
    ${f.err ? `<p class="xs mferr" role="alert">${esc(f.err)}</p>` : ""}<button style="width:100%;margin-top:12px" data-act="mfWhenOk">OK</button></div>`;
}
function mfWhenRead() { // valeurs tapées → { start, min } ou une erreur en clair
  const w = S.mf.w, f = S.mf.dt, [y, mo, d] = String(f.day || "").split("-").map(Number), [hh, mi] = String(f.time || "").split(":").map(Number), now = Date.now();
  if (!(y >= 1970) || !mo || !d) return { err: "Choisis un jour." }; if (!isFinite(hh) || !isFinite(mi)) return { err: "Choisis une heure de début." };
  const o = new Date(w.start), same = dateKey(o) === f.day && o.getHours() === hh && o.getMinutes() === mi, start = same ? w.start : new Date(y, mo - 1, d, hh, mi).getTime();
  let min = null;
  if (f.known) { const a = String(f.h).trim(), b = String(f.m).trim(); if (!/^\d*$/.test(a + b)) return { err: "La durée s'écrit en chiffres : heures et minutes." };
    min = (+a || 0) * 60 + (+b || 0); if (!min) { if (mfKnown(w)) return { err: "Indique une durée." }; min = null; } else if (min > 1439) return { err: "Une séance dure moins de 24 heures." }; }
  if (start > now) return { err: "Cette séance commencerait dans le futur." };
  const len = min != null ? min * 60000 : w.end ? w.end - w.start : 0; if (start + len > now + 60000) return { err: "Avec cette durée, la séance finirait dans le futur." };
  return { start, min };
}

// ---------- exercices ----------
function mfExMenu(i) {
  const e = S.mf.w.ex[i]; if (!e) return; const n = S.mf.w.ex.length;
  openSheet(svMenuSheet(mfName(e.id), [`<button data-act="mfSwap" data-i="${i}">Remplacer l'exercice</button>`, n > 1 ? `<button data-act="mfMoveAsk">Déplacer</button>` : "", `<button data-act="svExNote" data-i="${i}">${e.note ? "Modifier la note" : "Ajouter une note"}</button>`,
    e.ss ? `<button data-act="mfSSOff" data-i="${i}">Retirer du superset</button>` : n > 1 ? `<button data-act="mfSSAsk" data-i="${i}">Ajouter à un superset</button>` : "", `<button class="dangertxt" data-act="mfRmEx" data-i="${i}">Retirer l'exercice</button>`].filter(Boolean)));
}
// « Déplacer » : la même liste à glisser (≡) que pendant la séance (program.js) ; ↑ et ↓ pour le clavier et la lecture d'écran
function mfMoveSheet() {
  if (!S.mf) return ""; const ex = S.mf.w.ex;
  return `<div data-u="muscu"><div class="row between"><h2 style="margin:0">Déplacer</h2><button class="small" data-act="closeSheet">OK</button></div><div class="editl" style="margin-top:8px">${ex.map((e, i) => { const n = mfName(e.id), k = (e.sets || []).length;
    return `<div class="editrow" data-v="${i}"><div class="grow"><div class="b sm">${esc(n)}</div><div class="xs mut">${mfPl(k, "série", "séries")}</div></div><button class="mfarr" data-act="mfUpDown" data-i="${i}" data-v="-1"${i ? "" : " disabled"} aria-label="Monter ${esc(n)}">↑</button><button class="mfarr" data-act="mfUpDown" data-i="${i}" data-v="1"${i < ex.length - 1 ? "" : " disabled"} aria-label="Descendre ${esc(n)}">↓</button><span class="edith" aria-hidden="true">≡</span></div>`; }).join("")}</div></div>`;
}
function mfOrder(order) { const n = S.mf ? S.mf.w.ex.length : -1; if (!Array.isArray(order) || order.length !== n || new Set(order).size !== n) return false; S.mf.sv.focus = null; S.mf.sv.pad = null; mfUp(w => { w.ex = order.map(i => w.ex[i]); }); return true; }
// l'écran « Ajouter un exercice » de la séance, pour le brouillon (ajouter ou remplacer)
function mfPick(o) { if (S.mf.sv.focus) svClose(); ACT.addEx(); S.exPickFor = "mf"; S.mfPick = o; renderSheet(); }
const mfPicking = () => S.exPickFor === "mf" && !!S.mf && S.tab === "modif" && !!S.sheet;
const mfPickTitle = () => { const p = S.mfPick || {}; return p.i != null && S.mf && S.mf.w.ex[p.i] ? `Remplacer « ${mfName(S.mf.w.ex[p.i].id)} » par…` : "Ajouter un exercice"; };
const mfEmpty = (s, w) => { const o = { w: null, r: null, rir: null, wu: !!(s && s.wu) }; const t = (s && s.t) || sxLastSet(w) || w.start; if (t) o.t = t; return o; };
function mfPicked(id) {
  const m = S.mf, p = S.mfPick || {}; S.exPickFor = null; S.mfPick = null; S.exItems = null; closeSheet();
  if (p.i == null) { const at = m.w.ex.findIndex(e => e.id === id);
    if (at >= 0) { toast(`${mfName(id)} est déjà dans la séance`); mfShow(at); return; }
    mfUp(w => { w.ex.push({ id, sets: [mfEmpty(null, w)], pend: [] }); }); const i = m.w.ex.length - 1; svOpenCell(i, 0, SVR.colsOf(mtOf(id))[0].f); return; }
  const e = m.w.ex[p.i]; if (!e || e.id === id) return; const a = mtOf(e.id), b = mtOf(id), n = (e.sets || []).length;
  if (a === b || !n) { mfSwapDo(p.i, id, false); return; }
  S.mfSwapTo = { i: p.i, id }; openSheet(mfAsk(`Remplacer par ${mfName(id)} ?`, `Il ne se note pas pareil (${MT_LABEL[b].toLowerCase()} au lieu de ${MT_LABEL[a].toLowerCase()}) : ${n > 1 ? `les ${n} séries seront vidées, à toi de les remplir` : "la série sera vidée, à toi de la remplir"}.`, mfB("closeSheet", "Garder", "sec"), mfB("mfSwapOk", "Remplacer", "")));
}
function mfSwapDo(i, id, empty) {
  const old = S.mf.w.ex[i].id, ex0 = clone(S.mf.w.ex), mid = S.mf.id;
  mfUp(w => { const e = w.ex[i]; e.id = id; ["from", "swapped", "dropped", "start"].forEach(k => delete e[k]); if (empty) e.sets = e.sets.map(s => mfEmpty(s, w)); });
  svUndoShow(`${mfName(old)} remplacé`, () => mfBackTo(mid, ex0)); if (empty) svOpenCell(i, 0, SVR.colsOf(mtOf(id))[0].f);
}
const mfBackTo = (id, ex) => { if (S.mf && S.mf.id === id) { S.mf.sv.focus = null; S.mf.sv.pad = null; mfUp(w => { w.ex = ex; }); } };
const mfShow = i => setTimeout(() => { const el = document.querySelector(`[data-mfex="${i}"]`); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 40);

// ---------- enregistrer ----------
const mfHole = (s, mt) => !s.odd && !SVR.canLog(s, mt); // série pas remplie (pas une vieille série déjà incomplète)
function mfSave(force) {
  const m = S.mf; if (!m) return; m.then = "save"; if (m.sv.focus) svCommit(); if (mfBigWait()) { S.sheet = svBigSheet; render(); return; } m.then = null; m.sv.focus = null; m.sv.pad = null;
  const holes = m.w.ex.flatMap((e, i) => (e.sets || []).map((s, r) => (mfHole(s, mtOf(e.id)) ? { i, r } : null)).filter(Boolean));
  const left = m.w.ex.reduce((n, e) => n + (e.sets || []).filter(s => !mfHole(s, mtOf(e.id))).length, 0);
  if (!left) { openSheet(mfAsk("Supprimer cette séance ?", "Elle n'a plus aucune série. Elle sera retirée de ton historique et de tes records.", mfB("closeSheet", "Continuer à modifier", "sec"), mfB("mfDelOk", "Supprimer", "impred", ` data-v="${esc(m.id)}"`))); render(); return; }
  if (holes.length && !force) { S.mfHole = holes[0]; const n = holes.length; openSheet(mfAsk(n > 1 ? `${n} séries ne sont pas remplies` : "Une série n'est pas remplie", `${mfName(m.w.ex[holes[0].i].id)}${n > 1 ? " et d'autres" : ""}. Sans chiffre, ${n > 1 ? "elles ne seront pas gardées" : "elle ne sera pas gardée"}.`, mfB("mfFill", "Compléter", "sec"), mfB("mfSaveForce", n > 1 ? "Enregistrer sans elles" : "Enregistrer sans elle", ""))); render(); return; }
  const now = Store.get(m.id);
  if (now && now.live) { openSheet(mfAsk("Cette séance a repris", "Elle est de nouveau en cours : change-la dans l'onglet Séance. Ta correction n'est pas enregistrée.", mfB("closeSheet", "OK", ""), "")); render(); return; }
  if (!m.sure && (now ? JSON.stringify(now) !== m.base : true)) { openSheet(mfAsk(now ? "Cette séance a changé ailleurs" : "Cette séance a été supprimée ailleurs", now ? "Elle a été modifiée sur un autre appareil depuis que tu as commencé. Tu gardes laquelle ?" : "Elle a été retirée sur un autre appareil. Tu la gardes avec ta correction ?", mfB("mfOther", now ? "L'autre version" : "La laisser supprimée", "sec"), mfB("mfSure", "Ma correction", ""))); render(); return; }
  mfWrite();
}
// l'écriture, et tout ce qui est gardé à la fin d'une séance (le reste se recalcule tout seul)
function mfWrite() {
  const m = S.mf, id = m.id, old = JSON.parse(m.base), o = clone(m.w), A = mfSnap(); delete o._id; delete o.pendV;
  o.ex.forEach(e => { const mt = mtOf(e.id); e.sets = (e.sets || []).filter(s => !mfHole(s, mt)).map(s => { const z = Object.assign({}, s); delete z.odd; if (z.w == null) z.w = 0; if (z.r == null) z.r = 0; return z; }); delete e.pend; });
  o.ex = o.ex.filter(e => e.sets.length); mfSS(o); o.live = false; if (!o.end) o.end = o.start;
  if (o.imp && o.start !== old.start && o.start0 == null) o.start0 = old.start; // réimporter le même fichier : pas de doublon (recupPlan)
  if (o.name !== old.name) { const was = wSes(old), R = (progDocR().progs || {})[progActiveId()], isSes = n => Object.keys(progCur()).includes(progSesName(R, n)); // nom libre : elle reste la même séance du programme
    if (o.name === was || isSes(o.name)) delete o.ses; else if (was && was !== "Séance libre") o.ses = was; }
  if (o.autoEx) { delete o.autoEx; o.autoSeen = true; } // fermée toute seule : « Annuler » remettrait les séries d'avant la correction
  if (o.carryOut) { const n = (w, x) => (w.ex || []).reduce((t, e) => t + (e.id === x ? workSets(e).length : 0), 0); Object.keys(o.carryOut).forEach(x => { const add = n(o, x) - n(old, x); if (add > 0) o.carryOut[x] -= add; if (!(o.carryOut[x] > 0)) delete o.carryOut[x]; }); if (!Object.keys(o.carryOut).length) delete o.carryOut; } // série ajoutée ici : plus « à rattraper »
  o.fix = Date.now();
  mfDrop(id); S.mf = null; S.svUndo = null; S.sheet = null; S.tab = "histw"; mfFresh(); Store.set(id, o); mfFresh(); render(); window.scrollTo(0, 0);
  mfToast(mfSay(A, mfSnap(), [...new Set((old.ex || []).concat(o.ex).map(e => e.id))]));
}
const mfFresh = () => { if (typeof FAT !== "undefined") FAT.cache = null; }; // fatigue : seul calcul gardé en mémoire (60 s)
function mfSnap() { let nx = null; try { nx = progNext(); } catch (e) { /* pas de programme */ } const L = pgLog(pgDone()); return { best: L.best, vu: L.vu, next: nx && nx.name }; }
// « Séance corrigée. Ton record « … » passe de 800 à 80 kg. » : le record de charge s'il bouge, sinon la meilleure série
function mfRecDiff(a, b, id) {
  if (!a || !a.set) return null; const mt = mtOf(id), n = `Ton record « ${mfName(id)} »`; if (!b || !b.set) return { p: 0, t: `${n} est retiré` };
  if ((mt === "wr" || mt === "lest") && a.hv && b.hv && +a.hv.w !== +b.hv.w) return { p: 0, t: `${n} passe de ${mWN(+a.hv.w)} à ${mKg(+b.hv.w)}` };
  const x = fmtSet(a.set, mt), y = fmtSet(b.set, mt); return x === y ? null : { p: 1, t: `${n} passe de ${x} à ${y}` };
}
function mfSay(A, B, ids) {
  const L = [...new Map(ids.map(id => [hjKey(id), B.vu(id)])).values()].map(id => mfRecDiff(A.best[A.vu(id)], B.best[id], id)).filter(Boolean).sort((a, b) => a.p - b.p), k = L.length - 1;
  return `Séance corrigée.${L.length ? ` ${L[0].t}${k > 0 ? ` (et ${mfPl(k, "autre record change", "autres records changent")})` : ""}.` : ""}${B.next && A.next !== B.next ? ` Ta prochaine séance devient « ${seaVu(B.next)} ».` : ""}`;
}

// ---------- supprimer (toujours confirmé, puis « Annuler » quelques secondes) ----------
const mfDelAsk = id => openSheet(mfAsk("Supprimer cette séance ?", "Elle sera retirée de ton historique et de tes records.", mfB("closeSheet", "Annuler", "sec"), mfB("mfDelOk", "Supprimer", "impred", ` data-v="${esc(id)}"`)));
function mfDelete(id) {
  const doc = Store.get(id); if (!doc) return; const back = clone(doc), dr = mfAll()[id], hw = S.hw, A = mfSnap(); mfDrop(id); S.mf = null; S.svUndo = null; S.sheet = null;
  S.tab = (hw && hw.from) || "progress"; mfFresh(); Store.del(id); mfFresh(); render(); window.scrollTo(0, (hw && hw.y) || 0); const B = mfSnap();
  mfToast(`Séance supprimée.${B.next && A.next !== B.next ? ` Ta prochaine séance devient « ${seaVu(B.next)} ».` : ""}`, () => { mfFresh(); Store.set(id, back); if (dr) { const o = mfAll(); o[id] = dr; mfPut(o); } mfFresh(); render(); toast("Séance remise"); });
}

Object.assign(ACT, {
  openHist: el => mfRead(el.dataset.v),
  delW: el => mfDelAsk(el.dataset.v),
  mfBack: () => mfLeave(),
  mfMenu: el => openSheet(svMenuSheet(seaVu((Store.get(el.dataset.v) || {}).name || "Séance"), [...(mfCanShare(el.dataset.v) ? [`<button data-act="mfShare" data-v="${esc(el.dataset.v)}">Partager</button>`] : []), `<button data-act="snOpen" data-v="${esc(el.dataset.v)}">Photos et petit mot</button>`, `<button class="dangertxt" data-act="delW" data-v="${esc(el.dataset.v)}">Supprimer la séance</button>`])),
  mfDelOk: el => mfDelete(el.dataset.v),
  mfUndo: () => { const f = mfUndoFn; mfUndoFn = null; clearTimeout(mfT); $$(".toast").forEach(x => x.remove()); if (f) f(); },
  mfEdit: el => mfOpen(el.dataset.v),
  mfForget: el => { const id = el.dataset.v, d = mfAll()[id]; mfDrop(id); render(); mfToast("Modification oubliée", () => { const o = mfAll(); if (d) o[id] = d; mfPut(o); render(); }); },
  mfCell: (el, ev) => { const c = ev && ev.target && ev.target.closest && ev.target.closest(".svcv[data-f]"), i = +el.dataset.i, r = +el.dataset.r, id = S.hw && S.hw.id; if (!id) return; if (mfDraft(id)) { mfOpen(id); return; } // un brouillon attend : le reprendre
    const w = Store.get(id), s = w && w.ex[i] && w.ex[i].sets[r]; let f = c ? c.dataset.f : el.dataset.f; if (f === "rir" && s && s.wu) f = el.dataset.f; mfOpen(id, { i, r, f }); },
  mfCancel: () => { if (mfDirty()) openSheet(mfAsk("Quitter sans enregistrer ?", "Tes changements seront perdus.", mfB("closeSheet", "Continuer à modifier", "sec"), mfB("mfQuit", "Quitter sans enregistrer", "impred"))); else ACT.mfQuit(); },
  mfQuit: () => { const id = S.mf && S.mf.id; if (id) mfDrop(id); S.mf = null; S.svUndo = null; S.sheet = null; S.tab = "histw"; render(); window.scrollTo(0, 0); },
  mfSave: () => mfSave(), mfSaveForce: () => { closeSheet(); mfSave(true); }, mfSure: () => { S.mf.sure = true; closeSheet(); mfSave(true); },
  mfOther: () => ACT.mfQuit(), mfFill: () => { const h = S.mfHole; closeSheet(); if (h) { const s = S.mf.w.ex[h.i].sets[h.r], C = SVR.colsOf(mtOf(S.mf.w.ex[h.i].id)), c = C.find(x => s[x.f] == null || !(+s[x.f] > 0)) || C[0]; svOpenCell(h.i, h.r, c.f); } },
  mfRirCell: el => mfRirOpen(+el.dataset.i, +el.dataset.r),
  mfAddRow: el => { const i = +el.dataset.i; if (S.mf.sv.focus) svCommit(); if (S.svBig && S.sheet) return; const L = S.mf.w.ex[i].sets, z = L[L.length - 1], full = z && SVR.canLog(z, mtOf(S.mf.w.ex[i].id));
    mfUp(w => { const s = full ? Object.assign({}, z, { rir: null }) : mfEmpty(z, w); delete s.odd; if (full && s.wu) s.wu = false; w.ex[i].sets.push(s); }); svOpenCell(i, S.mf.w.ex[i].sets.length - 1, SVR.colsOf(mtOf(S.mf.w.ex[i].id))[0].f); },
  mfNote: () => { if (S.mf.sv.focus) svClose(); if (S.svBig && S.sheet) return; S.mf.nm = { name: S.mf.w.name || "", notes: S.mf.w.notes || "" }; openSheet(mfNoteSheet); },
  mfNoteOk: () => { const f = S.mf.nm, n = f.name.trim(); if (!n) { f.err = "Donne un nom à la séance."; renderSheet(); const a = $("#mfNm"); if (a) a.focus(); return; } closeSheet(); mfUp(w => { w.name = n; w.notes = f.notes.trim(); }); },
  mfWhen: () => { if (S.mf.sv.focus) svClose(); if (S.svBig && S.sheet) return; const w = S.mf.w, d = new Date(w.start), n = mfMin(w); S.mf.dt = { day: dateKey(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, known: mfKnown(w), h: String(Math.floor(n / 60)), m: String(n % 60) }; openSheet(mfWhenSheet); },
  mfDurAdd: () => { Object.assign(S.mf.dt, { known: true, h: "", m: "" }); renderSheet(); const a = $("#mfH"); if (a) a.focus(); },
  mfWhenOk: () => { const r = mfWhenRead(); if (r.err) { S.mf.dt.err = r.err; renderSheet(); return; } closeSheet(); mfUp(w => mfMove(w, r.start, r.min)); },
  mfExMenu: el => { if (S.mf.sv.focus) svClose(); if (S.svBig && S.sheet) return; mfExMenu(+el.dataset.i); },
  mfMoveAsk: () => openSheet(mfMoveSheet),
  mfUpDown: el => { const i = +el.dataset.i, j = i + +el.dataset.v, o = S.mf.w.ex.map((x, k) => k); if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; mfOrder(o); const b = document.querySelector(`#sheet .mfarr[data-i="${j}"][data-v="${el.dataset.v}"]`); if (b && !b.disabled) b.focus(); },
  mfSSAsk: el => { const i = +el.dataset.i, w = S.mf.w; openSheet(svMenuSheet(`Superset avec ${mfName(w.ex[i].id)}`, w.ex.map((e, j) => (j === i ? "" : `<button data-act="mfSSOk" data-i="${i}" data-v="${j}">${esc(mfName(e.id))}${e.ss ? ` <span class="xs mut">· superset ${esc(e.ss)}</span>` : ""}</button>`)).filter(Boolean))); },
  mfSSOk: el => { closeSheet(); mfUp(w => { sxLink(w.ex, +el.dataset.i, +el.dataset.v); }); },
  mfSSOff: el => { closeSheet(); mfUp(w => { sxUnlink(w.ex, +el.dataset.i); }); },
  mfRmEx: el => { const i = +el.dataset.i, e = S.mf.w.ex[i], n = e.sets.length; openSheet(mfAsk(`Retirer ${mfName(e.id)} ?`, n ? `${n > 1 ? `Ses ${n} séries seront effacées` : "Sa série sera effacée"} de cette séance.` : "", mfB("closeSheet", "Garder", "sec"), mfB("mfRmExOk", "Retirer", "impred", ` data-i="${i}"`))); },
  mfRmExOk: el => { const i = +el.dataset.i, ex0 = clone(S.mf.w.ex), id = S.mf.id; closeSheet(); S.mf.sv.focus = null; S.mf.sv.pad = null; mfUp(w => { w.ex.splice(i, 1); mfSS(w); }); svUndoShow("Exercice retiré", () => mfBackTo(id, ex0)); },
  mfAddEx: () => mfPick({}), mfSwap: el => mfPick({ i: +el.dataset.i }), mfSwapOk: () => { const t = S.mfSwapTo; closeSheet(); if (t) mfSwapDo(t.i, t.id, true); }
});
if (typeof NAV_OF !== "undefined") Object.assign(NAV_OF, { histw: "progress", modif: "progress" });
(function () {
  // choix d'un exercice et « Créer + » : dans le brouillon, jamais dans la séance en cours
  const pk0 = ACT.pickEx; ACT.pickEx = function (el) { if (!mfPicking()) return pk0.apply(this, arguments); let id = el.dataset.v;
    if (!EX[id] && !customEx()[id]) { const root = /^v_/.test(id) ? Object.keys(EX_DB).find(r => id.startsWith("v_" + r + "_")) : null; id = root ? ensureVariant(root, id) : null; } if (!id || (customEx()[id] || {}).deleted) return; mfPicked(id); };
  const ca0 = ACT.exAddCancel; ACT.exAddCancel = function () { if (S.exPickFor === "mf") { S.exPickFor = null; S.mfPick = null; closeSheet(); return; } return ca0.apply(this, arguments); };
  const xn0 = ACT.exNewOpen; ACT.exNewOpen = function () { const p = mfPicking() ? S.mfPick || {} : null, r = xn0.apply(this, arguments); if (p && S.cx) { S.cx.add = false; S.cx.mf = p; } return r; };
  const cs0 = ACT.cxSave; ACT.cxSave = function () { const c = S.cx, p = c && !c.id && c.mf, had = new Set(Object.keys(customEx())), r = cs0.apply(this, arguments);
    if (p && !S.cx && S.mf && S.tab === "modif") { const C = customEx(), id = Object.keys(C).find(k => !had.has(k)) || Object.keys(C).find(k => C[k].name === c.name && !C[k].deleted); if (id) { S.mfPick = p; mfPicked(id); } } return r; };
  // ce qu'on tape dans les feuilles « Nom et note » et « Date et durée » : gardé si l'écran se redessine (synchro)
  const F = { mfNm: ["nm", "name"], mfNt: ["nm", "notes"], mfDay: ["dt", "day"], mfTime: ["dt", "time"], mfH: ["dt", "h"], mfM: ["dt", "m"] };
  const keep = ev => { const f = ev.target && F[ev.target.id]; if (f && S.mf && S.mf[f[0]]) S.mf[f[0]][f[1]] = ev.target.value; };
  document.addEventListener("input", keep, true); document.addEventListener("change", keep, true);
  // brouillons en attente : rappelés en haut de l'historique (l'app a pu se fermer au milieu)
  mfWaitHTML = () => Object.keys(mfAll()).filter(mfDraft).map(id => `<button class="svline mfwaitl" data-act="mfEdit" data-v="${esc(id)}"><span class="grow"><b>Modification pas finie</b><span class="xs mut">${esc(seaVu(Store.get(id).name || "Séance"))} · ${esc(fmtDay(dateKey(new Date(Store.get(id).start))))}</span></span><span>Reprendre ›</span></button>`).join("");
})();
