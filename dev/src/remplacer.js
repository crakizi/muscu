// ===================== REMPLACER (C6, C7) ET DOULEURS : écrans web (09/12/2026) =====================
// Cahier 2026-12-09-remplacer-conseille-douleurs-design.md. Maquettes validées par Vuthy : C5 → C6 → C7 (remplacer), 2A (Mes douleurs),
// 4A (« J'ai mal à… » dans la fenêtre Remplacer), 4c (ligne ⚠ dans la séance), 5 (badge « conseillé · raison », section ⚠), 6 (suivi).
// Idées de Hevy (zones, exercices à risque), Fitbod (intensité, « Marquer comme non blessé ») et Alpha (menu ⋯) ; à notre sauce : la raison
// du conseil, la douleur déclarée sans quitter la séance (2 touches), le suivi toutes les 2 semaines. Règles : douleurs.js et conseil.js.

// ---------- C6 · la fenêtre « Remplacer » ----------
// S.rp = { i, tab: "sug" | "recent" | "all", q, eq, mus, hurt (ligne « J'ai mal à… » ouverte), ask (zone en attente d'accord), undo (douleur ajoutée) }
// S.rpAll = « Tout afficher » touché (aussi les exercices proches hors de sa salle) : gardé d'un remplacement à l'autre tant que l'app reste ouverte
function rpOpen(i) { S.rp = { i, tab: "sug", q: "", eq: "", mus: "", hurt: false, ask: null, undo: null }; openSheet(rpSheet); }
const rpThumb = (img, x) => img ? `<div class="exvt"><img src="${exThumb(img)}" loading="lazy" alt="" onerror="this.remove()"></div>`
  : `<div class="exvt">${x ? bodyThumbHTML({ prim: x.prim, sec: x.sec, focus: x.focus }) : ""}</div>`;
function rpRow(r, opt) {
  const x = getEx(r.id), risk = r.risk && opt && opt.dim;
  return `<div class="entry exrow rprow${risk ? " rpdim" : ""}">${rpThumb(r.img, x)}
    <div class="grow"><div class="b">${esc(r.name)}</div><div class="xs mut">${esc(r.line || "")}</div>
      ${r.why != null ? `<span class="rpbadge">conseillé${r.why ? " · " + esc(r.why) : ""}</span>` : ""}
      ${r.risk && !risk ? `<div class="xs rpwarn">⚠ peut charger ${esc(painZone(r.risk).ton)}</div>` : ""}</div>
    <button class="ghost small rptake" data-act="rpTake" data-v="${esc(r.id)}">Prendre</button></div>`;
}
// Récents / Tous et toute recherche : moteur de « Ajouter un exercice » (exSearch), sans l'exercice remplacé ni ceux de la séance
function rpSearchRows(v) {
  const { items, stats } = exAddData(), w = liveWorkout(), inW = new Set((w?.ex || []).map(e => e.id)), ban = banned();
  const mus = S.rp.mus ? (EX_GROUPS.find(g => g.key === S.rp.mus) || {}).muscles : null;
  const q = (S.rp.q || "").trim(), tab = q || S.rp.eq || mus ? "all" : S.rp.tab === "recent" ? "recent" : "all";
  let list = exSearch(items, { q, eq: S.rp.eq || null, mus, tab }, stats).filter(x => !inW.has(x.id) && !ban.has(x.id));
  if (tab === "recent") list = list.filter(x => stats[x.id]);
  list = list.slice(0, 40); const rk = riskMap(list.map(x => x.id)), from = altFrom(v.id);
  return list.map(x => ({ id: x.id, name: x.name, img: x.img, line: altHint(x.id, from) || [MUSCLES[x.prim[0]]?.[1] || "", EX_EQ_TXT[exEqOf(x)] || ""].filter(Boolean).join(" · "), why: null, risk: rk[x.id] || null }));
}
function rpListHTML(v) {
  const searching = !!((S.rp.q || "").trim() || S.rp.eq || S.rp.mus);
  if (!searching && S.rp.tab === "sug") {
    // option B (Vuthy, 10/12) : sa salle d'abord ; « Tout afficher › » ajoute dessous les exercices proches hors de sa salle (« pas dans ta salle »)
    const all = !!v.all, bar = `<div class="rpgym xs"><span class="mut">${all ? "Tous les exercices proches" : v.txt.bar}</span><button class="linkbtn" data-act="rpAll" aria-pressed="${all}">${all ? v.txt.seul : "Tout afficher ›"}</button></div>`;
    const none = all ? "Aucun exercice proche. Cherche dans « Tous »." : `${v.txt.vide}${v.risky.length ? " qui ménage ta douleur" : ""}. Touche « Tout afficher ».`;
    const rows = bar + (v.sug.concat(v.out || []).map(r => rpRow(r)).join("") || `<p class="sm mut c" style="margin:16px 8px">${none}</p>`);
    const risky = v.risky.length ? `<div class="rprisk"><div class="xs b rpwarn">⚠ ${esc(v.riskTitle.toUpperCase())}</div>${v.risky.map(r => rpRow(r, { dim: true })).join("")}</div>` : "";
    return rows + risky;
  }
  const rows = rpSearchRows(v);
  return rows.map(r => rpRow(r)).join("") || `<p class="sm mut c" style="margin:16px 8px">${S.rp.tab === "recent" && !searching ? "Pas encore d'exercice récent." : "Aucun exercice. Enlève un filtre ou change la recherche."}</p>`;
}
function rpSheet() {
  const v = replaceView(S.rp.i, !!S.rpAll); if (!v) { setTimeout(closeSheet, 0); return ""; } const x = getEx(v.id);
  const head = `<div class="row rphead">${rpThumb(v.img, x)}<div class="grow"><div class="xs mut">Remplacer</div><div class="b">${esc(v.name)}</div></div><button class="ghost small" data-act="closeSheet">Annuler</button></div>`;
  const ctl = `<div class="row rpctl"><input placeholder="🔍 Chercher" value="${esc(S.rp.q)}" data-input="rpQ" autocomplete="off" aria-label="Chercher un exercice">
    <select data-input="rpEq" aria-label="Matériel"><option value="">Matériel</option>${EX_EQ_PILLS.filter(p => p[0] !== "autre").map(([k, l]) => `<option value="${k}" ${S.rp.eq === k ? "selected" : ""}>${l}</option>`).join("")}</select>
    <select data-input="rpMus" aria-label="Muscle"><option value="">Muscle</option>${EX_GROUPS.map(g => `<option value="${g.key}" ${S.rp.mus === g.key ? "selected" : ""}>${g.label}</option>`).join("")}</select></div>`;
  const band = v.pains.length ? `<div class="rpband xs">🩹 On tient compte de ${esc(v.pains.map(p => p.ton).join(" et "))} · <button class="linkbtn" data-act="painsOpen">Modifier</button></div>` : "";
  const hurt = rpHurtHTML(v);
  const tabs = `<div class="segtabs rptabs" role="tablist">${[["sug", "Suggestions"], ["recent", "Récents"], ["all", "Tous"]].map(([k, l]) => `<button role="tab" aria-selected="${S.rp.tab === k}" class="${S.rp.tab === k ? "on" : ""}" data-act="rpTab" data-v="${k}">${l}</button>`).join("")}</div>`;
  return `<div class="rp">${head}${ctl}${band}${hurt}${tabs}<div id="rpList">${rpListHTML(v)}</div>${rpUndoHTML()}${rpDecHTML(v)}</div>`;
}
// 4A · « 🩹 J'ai mal à… » : fermée par défaut ; pastilles = les zones que l'exercice charge, puis « Autre… » ; 1re fois : l'accord
function rpHurtHTML(v) {
  if (S.rp.ask) return painAskHTML(S.rp.ask, "rpAgree", "rpAgreeNo");
  if (!S.rp.hurt) return `<button class="rphurt xs" data-act="rpHurt" aria-expanded="false">🩹 J'ai mal à…</button>`;
  const have = new Set(v.pains.map(p => p.zone));
  return `<div class="rphurt open"><div class="row between"><span class="xs b">🩹 J'ai mal à…</span><button class="ghost small" data-act="rpHurt" aria-label="Fermer">✕</button></div>
    <div class="chips">${v.hurt.filter(z => !have.has(z.zone)).map(z => `<button class="chip" data-act="rpPain" data-v="${esc(z.zone)}">${esc(z.pill)}</button>`).join("")}<button class="chip" data-act="painsOpen" data-v="add">Autre…</button></div></div>`;
}
// l'accord, la 1re fois (cahier § 4.1) ; « Pas un avis médical » discret
const painAskHTML = (zone, yes, no) => `<div class="rpask"><div class="sm b">On enregistre cette douleur dans ton compte pour adapter tes exercices. D'accord ?</div>
  <div class="xs mut">Donnée de santé : seulement dans ton compte, jamais partagée. Pas un avis médical.</div>
  <div class="row" style="gap:8px;margin-top:8px"><button class="sec small grow" data-act="${no}">Non merci</button><button class="small grow" data-act="${yes}" data-v="${esc(zone)}">D'accord</button></div></div>`;
function rpUndoHTML() { const u = S.rp.undo; if (!u) return ""; const z = painZone(u.zone);
  return `<div class="rptoast sm">${esc(painCap(z.one))} ajouté${z.f ? "e" : ""} à Mes douleurs · <button class="linkbtn" data-act="rpUndo">Annuler</button></div>`; }
// « Ma salle », lot E (cahier § 8.6) : collée en bas, « Pas cette machine ici ? Décoche « Développé incliné » dans ta salle. Décocher › ».
// Un toucher décoche la ligne dans le lieu du jour seulement ; le bandeau « … décoché en salle. Annuler » la remet comme elle était.
// S.rp.dec = { id, nom, lieu, avant } tant que le bandeau est là (la ligne ne se propose pas pendant ce temps).
function rpDecHTML(v) {
  const d = S.rp.dec;
  if (d) return `<div class="rptoast rpdecok sm" role="status">« ${esc(d.nom)} » décoché ${lieuNom(d.lieu, 2)}. <button class="linkbtn" data-act="rpDecUndo">Annuler</button></div>`;
  if (!v.dec || S.rp.undo) return "";
  return `<div class="rpdec"><span class="grow sm"><b>${v.dec.q}</b> ${esc(v.dec.t)}</span><button class="linkbtn" data-act="rpDec" data-v="${esc(v.dec.id)}">Décocher ›</button></div>`;
}
function rpDec(id) { const L = lieuDuJour(), l = salleLigne(id); if (!l || !salleCoche(L, id)) return false;
  const avant = salleBrut(L, id); salleSet(L, id, false); if (S.rp) S.rp.dec = { id, nom: l.nom, lieu: L, avant }; return true; }
function rpDecUndo() { const d = S.rp && S.rp.dec; if (!d) return false; salleRemet(d.lieu, d.id, d.avant); S.rp.dec = null; return true; }
function rpAddPain(zone) { const p = painAdd(zone, 2, "seance"); S.rp.ask = null; S.rp.hurt = false; S.rp.undo = p ? { zone } : null; renderSheet(); }
// « Prendre » : même règle qu'avant (29/11) ; avec des séries notées on demande d'abord
function rpTake(id) {
  const i = S.rp.i, w = liveWorkout(), e = w?.ex[i]; if (!e) return; const n = (e.sets || []).length, name = getEx(e.id).name, nn = getEx(id).name;
  const go = () => { const r = replaceTake(i, id); S.rp = null; closeSheet(); if (r) toast(r.added ? `${nn} ajouté sous ${name}` : `Remplacé par ${nn}`); };
  if (!n) { go(); return; }
  S.varGo = go; openSheet(() => `<h2>${n > 1 ? `Tes ${n} séries de ${esc(name)} restent notées.` : `Ta série de ${esc(name)} reste notée.`}</h2><p class="sm mut">On continue avec ${esc(nn)} ?</p>
    <div class="row"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="varGo">Continuer</button></div>`);
}

// ---------- C7 · « Ne plus me le proposer » ----------
function hideSheet(i) {
  return () => { const e = liveWorkout()?.ex[i]; if (!e) return ""; const x = getEx(e.id), img = exImgOf(e.id);
    return `<div class="c rpc7">${img ? `<div class="exvt rpc7img"><img src="${exThumb(img)}" alt="" onerror="this.remove()"></div>` : ""}
      <h2>Ne plus te proposer « ${esc(x.name)} » ?</h2>
      <p class="sm mut">Il sera retiré de tes séances à venir et n'apparaîtra plus dans les suggestions. Tes anciennes séries restent dans l'historique. Tu peux le remettre dans Profil › Exercices masqués.</p>
      <button class="grow" style="width:100%" data-act="hideOk" data-i="${i}">Ne plus le proposer</button><button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button></div>`; };
}

// ---------- 4c · la ligne ⚠ sous le nom d'un exercice de la séance ----------
function riskLineHTML(exId, i) { const z = exRisk(exId); if (!z) return "";
  return `<button class="rpline xs" data-act="rpOpen" data-i="${i}" aria-label="Peut charger ${esc(painZone(z).ton)}. Remplacer"><span>⚠ Peut charger ${esc(painZone(z).ton)}</span><b>Remplacer ›</b></button>`; }

// ---------- 2A · Profil › Mes douleurs ----------
// S.pn = { info (bulle ⓘ), more (zone dont la feuille ⋯ est ouverte), add (bloc « ＋ »), ask (zone en attente d'accord) }
// petit corps avec la zone en rouge (comme Hevy) : silhouette simple, un point par zone
const PAIN_DOT = { cou: [20, 11], epaule: [13, 15], coude: [10, 25], poignet: [8, 33], haut_dos: [20, 18], bas_dos: [20, 28], hanche: [15, 33], genou: [16, 45], cheville: [16, 56], autre: [20, 24] };
function painBodySVG(zone) { const [cx, cy] = PAIN_DOT[zone] || PAIN_DOT.autre;
  return `<svg class="pnbody" viewBox="0 0 40 62" width="34" height="52" aria-hidden="true"><g fill="var(--chip)"><circle cx="20" cy="6" r="5"/><rect x="13" y="12" width="14" height="22" rx="5"/>
    <rect x="7" y="13" width="5" height="21" rx="2.5"/><rect x="28" y="13" width="5" height="21" rx="2.5"/><rect x="13.5" y="33" width="6" height="26" rx="3"/><rect x="20.5" y="33" width="6" height="26" rx="3"/></g>
    <circle cx="${cx}" cy="${cy}" r="3.6" fill="var(--fn-err, #d33)"/></svg>`; }
// bloc réutilisable « zones + intensité » (1A) : questionnaire du début (plus tard), « ＋ Ajouter une douleur »
function painPickerHTML(st, act) {
  const have = new Set(pains().map(p => p.zone));
  return `<div class="pnpick"><div class="sm b">Où ?</div><div class="chips">${PAIN_ZONES.map(z => `<button class="chip ${st.zone === z.k ? "on" : ""}" data-act="${act}Zone" data-v="${z.k}" ${have.has(z.k) && z.k !== "autre" ? "disabled" : ""}>${esc(z.pill)}</button>`).join("")}</div>
    ${st.zone === "autre" ? `<input data-input="${act}Txt" maxlength="40" placeholder="ex. talon, mâchoire" value="${esc(st.txt || "")}" aria-label="Où as-tu mal ?">` : ""}
    <div class="sm b" style="margin-top:10px">C'est comment ?</div>
    <div class="pnlvl">${[[1, "Légère", "je m'entraîne presque normalement"], [2, "Moyenne", "certains mouvements font mal"], [3, "Forte", "je ne peux pas la charger"]].map(([l, t, d]) =>
      `<button class="pnlv ${(st.level || 2) === l ? "on" : ""}" data-act="${act}Lvl" data-v="${l}"><span class="b sm">${t}</span><span class="xs mut">${d}</span></button>`).join("")}</div></div>`;
}
function viewDouleurs() {
  const L = pains(), st = S.pn || (S.pn = {}), n = L.length;
  const head = `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="profile" aria-label="Retour au profil">‹</button>
    <h1 style="margin:0">Mes douleurs</h1><button class="ghost pninfo" data-act="pnInfo" aria-label="Ce que ça change" aria-expanded="${!!st.info}">ⓘ</button><span class="grow"></span>
    <button class="ghost pnplus" data-act="pnAdd" aria-label="Ajouter une douleur">＋</button></div>`;
  const info = st.info ? `<div class="card pnbubble sm"><b>Ce que ça change</b><ul><li>« conseillé » ne propose plus d'exercice qui charge ces zones</li><li>⚠ sur les exercices à risque de tes séances</li><li>on te demande toutes les 2 semaines si ça va mieux</li></ul></div>` : "";
  const add = st.add ? `<div class="card">${st.ask ? painAskHTML("", "pnAgree", "pnAgreeNo") : painPickerHTML(st, "pn")}
    ${st.ask ? "" : `<div class="row" style="gap:8px;margin-top:10px"><button class="sec grow" data-act="pnAddNo">Annuler</button><button class="grow" data-act="pnSave" ${st.zone ? "" : "disabled"}>Enregistrer</button></div>`}</div>` : "";
  const list = n ? `<div class="plist">${L.map(p => `<div class="prow-in pnrow">${painBodySVG(p.zone)}<div class="grow"><div class="b">${esc(painCap(painName(p)))}</div><div class="xs mut">${esc(painSinceTxt(p))}</div></div>
      <button class="ghost small pnmore" data-act="pnMore" data-v="${esc(p.zone)}" aria-label="Options : ${esc(painName(p))}">⋯</button></div>`).join("")}</div>`
    : st.add ? "" : `<div class="card c"><p class="sm mut" style="margin:6px 0 10px">Aucune douleur</p><button class="sec" data-act="pnAdd">＋ Ajouter une douleur</button></div>`;
  return `${head}${info}${add}${list}<p class="xs mut pnfoot">🔒 Donnée de santé : seulement avec ton accord, dans ton compte. Pas un avis médical.</p>`;
}
// feuille ⋯ d'une douleur : On évite / On privilégie, Modifier (intensité), ✓ Je n'ai plus mal
function painMoreSheet(zone) {
  return () => { const p = pains().find(q => q.zone === zone); if (!p) { setTimeout(closeSheet, 0); return ""; } const ap = painAvoidPrefer(zone), ed = S.pn && S.pn.edit;
    return `<h2 class="c">${esc(painCap(painName(p)))}</h2>
      ${ap.avoid.length || ap.prefer.length ? `<div class="pnap sm">${ap.avoid.length ? `<div><b class="rpwarn">On évite</b> : ${esc(ap.avoid.join(", "))}</div>` : ""}${ap.prefer.length ? `<div><b class="pnok">On privilégie</b> : ${esc(ap.prefer.join(", "))}</div>` : ""}</div>` : ""}
      ${ed ? `<div class="pnlvl">${[[1, "Légère"], [2, "Moyenne"], [3, "Forte"]].map(([l, t]) => `<button class="pnlv ${p.level === l ? "on" : ""}" data-act="pnLvlSet" data-v="${esc(zone)}" data-l="${l}"><span class="b sm">${t}</span></button>`).join("")}</div>`
        : `<button class="sec" style="width:100%" data-act="pnEdit">✎ Modifier (intensité)</button>`}
      <button class="pnokbtn" style="width:100%;margin-top:8px" data-act="pnGone" data-v="${esc(zone)}">✓ Je n'ai plus mal</button>`; };
}

// ---------- 6 · le suivi « Ton épaule, ça va mieux ? » (en haut de l'onglet Séance) ----------
function painFollowHTML() { if (typeof painFollowUp !== "function") return ""; const p = painFollowUp(); if (!p) return "";
  return `<div class="card pnfollow"><div class="row between"><div><div class="b">🩹 ${esc(painCap(p.zone === "autre" ? "ta douleur" : painZone(p.zone).ton))}, ça va mieux ?</div><div class="xs mut">${esc(painAgoTxt(p))}</div></div>
    <button class="ghost small" data-act="pnLater" data-v="${esc(p.zone)}" aria-label="Plus tard">✕</button></div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="pnokbtn grow" data-act="pnGone" data-v="${esc(p.zone)}">Je n'ai plus mal</button><button class="sec grow" data-act="pnLater" data-v="${esc(p.zone)}">Encore un peu</button></div></div>`; }

// ---------- actions ----------
Object.assign(ACT, {
  rpOpen: el => rpOpen(+el.dataset.i),
  rpDec: el => { if (rpDec(el.dataset.v)) renderSheet(); },
  rpDecUndo: () => { if (rpDecUndo()) renderSheet(); },
  rpTab: el => { S.rp.tab = el.dataset.v; renderSheet(); },
  rpAll: () => { S.rpAll = !S.rpAll; renderSheet(); }, // l'app s'en souvient tant qu'elle reste ouverte (pas enregistré)
  rpHurt: () => { S.rp.hurt = !S.rp.hurt; renderSheet(); },
  rpPain: el => { const z = el.dataset.v; if (!painsAgreed()) { S.rp.ask = z; renderSheet(); return; } rpAddPain(z); },
  rpAgree: el => { painAgree(); rpAddPain(el.dataset.v); },
  rpAgreeNo: () => { S.rp.ask = null; renderSheet(); },
  rpUndo: () => { if (S.rp.undo) painRemove(S.rp.undo.zone); S.rp.undo = null; renderSheet(); },
  rpTake: el => rpTake(el.dataset.v),
  hideAsk: el => openSheet(hideSheet(+el.dataset.i)),
  hideOk: el => { const e = liveWorkout()?.ex[+el.dataset.i]; const name = e ? getEx(e.id).name : ""; const r = hideLive(+el.dataset.i); closeSheet(); if (r) toast(`« ${name} » ne te sera plus proposé`); },
  painsOpen: el => { S.rp = null; closeSheet(); S.pn = el.dataset.v === "add" ? { add: true, zone: null, level: 2 } : {}; S.tab = "douleurs"; window.scrollTo(0, 0); render(); },
  pnInfo: () => { S.pn = Object.assign(S.pn || {}, { info: !(S.pn && S.pn.info) }); render(); },
  pnAdd: () => { S.pn = Object.assign(S.pn || {}, { add: true, zone: null, level: 2, txt: "" }); render(); },
  pnAddNo: () => { S.pn = { info: S.pn && S.pn.info }; render(); },
  pnZone: el => { S.pn.zone = el.dataset.v; render(); },
  pnLvl: el => { S.pn.level = +el.dataset.v; render(); },
  pnSave: () => { const st = S.pn; if (!st.zone) return; if (!painsAgreed()) { st.ask = true; render(); return; } painAdd(st.zone, st.level || 2, "profil", st.txt); S.pn = {}; render(); },
  pnAgree: () => { painAgree(); const st = S.pn; st.ask = false; painAdd(st.zone, st.level || 2, "profil", st.txt); S.pn = {}; render(); },
  pnAgreeNo: () => { S.pn = {}; render(); },
  pnMore: el => { S.pn = Object.assign(S.pn || {}, { edit: false }); openSheet(painMoreSheet(el.dataset.v)); },
  pnEdit: () => { S.pn = Object.assign(S.pn || {}, { edit: true }); renderSheet(); },
  pnLvlSet: el => { painSet(el.dataset.v, +el.dataset.l); S.pn.edit = false; renderSheet(); render(); },
  pnGone: el => { const p = painRemove(el.dataset.v); closeSheet(); render(); if (p) toast(`${painCap(painName(p))} : retiré${painZone(p.zone).f ? "e" : ""} de Mes douleurs`); },
  pnLater: el => { painAskLater(el.dataset.v); render(); },
});
document.addEventListener("input", ev => { const el = ev.target, k = el && el.dataset && el.dataset.input; if (!k) return;
  if (k === "rpQ" && S.rp) { S.rp.q = el.value; const v = replaceView(S.rp.i, !!S.rpAll), box = $("#rpList"); if (v && box) box.innerHTML = rpListHTML(v); }
  else if (k === "pnTxt" && S.pn) S.pn.txt = el.value; });
document.addEventListener("change", ev => { const el = ev.target, k = el && el.dataset && el.dataset.input; if (!k || !S.rp) return;
  if (k === "rpEq") { S.rp.eq = el.value; renderSheet(); } else if (k === "rpMus") { S.rp.mus = el.value; renderSheet(); } });
// Profil : « Mes douleurs » (2 en cours) en haut de la carte Séance ; « Exercices écartés » s'appelle maintenant « Exercices masqués » (C7)
(function () { const vp0 = viewProfile; viewProfile = function () { const n = pains().length;
  return vp0.apply(this, arguments).replace('<div class="card"><h2>Séance</h2>', `<div class="card"><h2>Séance</h2><button class="sec pnentry" style="width:100%;margin-bottom:10px" data-act="tab" data-v="douleurs">🩹 Mes douleurs${n ? ` <span class="xs mut">· ${n} en cours</span>` : ""} ›</button>`)
    .replace("Exercices écartés (« Ne plus jamais me proposer ») :", "Exercices masqués (« Ne plus me le proposer ») :"); }; })();

// ---------- fiche › Bien le faire : « Articulations sollicitées » (cahier § 4.9, bonus) ----------
// une ligne par zone chargée (barre de 1 à 3) ; avec une douleur sur l'une d'elles, un cadre ambre et le remplaçant conseillé
// (en séance : « Voir les remplaçants › » ouvre Remplacer ; hors séance : sa fiche). Estimation pour trier, pas un avis médical.
const ART_WORD = { 1: "un peu", 2: "moyennement", 3: "beaucoup" };
const painAuLe = z => { const le = painZone(z).le; return le.indexOf("le ") === 0 ? "au " + le.slice(3) : "à " + le; };
function artBlockHTML(exId, i, live) {
  const a = artOf(exId), zones = Object.keys(a).filter(z => a[z] > 0); if (!zones.length) return "";
  const order = PAIN_ZONES.map(z => z.k), Z = zones.sort((x, y) => order.indexOf(x) - order.indexOf(y)); // artOf : { epaule: 3, coude: 2… }
  const hurt = riskZones(a, pains())[0] || null;
  let warn = "";
  if (hurt) { const w = live ? liveWorkout() : null, b = rankFor(exId, w ? w.ex.map(e => e.id) : []).best;
    const go = live ? `<button class="linkbtn" data-act="rpOpen" data-i="${i}">Voir les remplaçants ›</button>` : b ? `<button class="linkbtn" data-act="ficheOpen" data-v="${esc(b.id)}">Voir sa fiche ›</button>` : "";
    warn = `<div class="artwarn sm">Tu as une douleur ${esc(painAuLe(hurt))} : ${b ? `<b>${esc(getEx(b.id).name)}</b> est plus doux.` : "cet exercice peut la charger."} ${go}</div>`; }
  return `<h4 class="exh">Articulations sollicitées</h4><div class="artlist">${Z.map(z => { const n = a[z];
    return `<div class="artrow${z === hurt ? " hurt" : ""}"><span class="sm">${esc(painCap(painZone(z).one))}</span><span class="artbar" aria-label="${ART_WORD[n]}">${[1, 2, 3].map(k => `<i${k <= n ? ' class="on"' : ""}></i>`).join("")}</span><span class="xs mut">${ART_WORD[n]}</span></div>`; }).join("")}</div>${warn}`;
}
