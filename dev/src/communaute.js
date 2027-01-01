// ===================== PROFIL › COMMUNAUTÉ (lot 3, 30/12/2026, cahier privé « profil, communauté et rangs ») =====================
// PAS dans l'app publiée : build.py ne met ce fichier (et tout Amis) que si AMIS_TEST=1, pour les tests. Vuthy dira quand ouvrir Amis.
// Petits onglets Amis · Classement · Défis · Groupes, dessins fins et nom écrit dessous ; l'onglet ouvert touche la page (chemise de bureau).
// Amis : la semaine de chacun en images (séance = muscles, repas = plat) et 👏. Classement : podium de la semaine puis la liste.
// Défis : un en grand, à deux (deux Kettles, barre à deux couleurs), les autres dessous. Page d'un ami : deux blasons face à face, puis la comparaison.
// Ce qui part chez les amis pour le classement et les défis : par jour, un nombre de séances et « repas notés oui/non » (fr_days), rien d'autre.
// Les amis ne reçoivent que des totaux de la semaine (fr_board) ou d'un défi (fr_defis). Une séance « Moi seul » compte dans ces totaux,
// sans son nom ni son détail (choix de Claude, à confirmer). Aucun rang n'est calculé (les blasons sont en ombre).
// « Mon app sert à » : muscu seule = séances seulement ; nutrition seule = repas notés seulement (pas de défi ni de classement de séances).
// Tout texte d'un ami passe par frClean (friendsclean.js) puis esc().

const CM_TABS = [["amis", "Amis"], ["classement", "Classement"], ["defis", "Défis"], ["groupes", "Groupes"]];
const CM_IC = { // dessins fins (traits), même style que les icônes de la barre
  amis: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><circle cx="17" cy="9" r="2.6"/><path d="M16.2 14.4c2.6.2 4.3 2 4.8 4.8"/>',
  classement: '<path d="M4 20h16"/><path d="M9.5 20V9h5v11"/><path d="M4.5 20v-6h5"/><path d="M14.5 20v-8h5v8"/>',
  defis: '<path d="M5 4l6 8M19 4l-6 8"/><circle cx="12" cy="16" r="4.2"/><path d="M12 14.2v3.6M10.4 16h3.2"/>',
  groupes: '<circle cx="12" cy="7.5" r="2.8"/><circle cx="5.5" cy="11" r="2.3"/><circle cx="18.5" cy="11" r="2.3"/><path d="M7.5 20c.5-3 2.3-4.8 4.5-4.8s4 1.8 4.5 4.8"/><path d="M2 19c.3-2 1.5-3.4 3.3-3.6M22 19c-.3-2-1.5-3.4-3.3-3.6"/>'
};
const cmSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${CM_IC[k]}</svg>`;
const cmMode = () => (typeof pfMode === "function" ? pfMode() : "both"); // both · muscu · nutri
const cmSport = () => cmMode() !== "nutri", cmFood = () => cmMode() !== "muscu";
const cmPts = r => (cmSport() ? r.seances : 0) + (cmFood() ? r.jours : 0); // classement : 1 point par séance et par jour noté, selon le mode (à valider)
const cmPtsW = n => `${n} point${n > 1 ? "s" : ""}`;
const CM_DAYL = ["L", "M", "M", "J", "V", "S", "D"];
const cmDayL = ts => { const d = new Date(ts); return I18N.chain.length ? d.toLocaleDateString(curLang(), { weekday: "narrow" }) : CM_DAYL[(d.getDay() + 6) % 7]; }; // la lettre du jour, dans la langue de l'app
// avatars : une couleur par personne (tirée de son identifiant), ses initiales en blanc ; moi = Kettle (maquettes)
const CM_AVC = ["#7a2840", "#2a8a87", "#4a5f8a", "#b9774a", "#5d6b3a", "#8a5aa8", "#a0446a", "#3f7a5a"];
const cmAvCol = id => { let h = 2166136261; String(id || "").split("").forEach(c => { h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; }); h ^= h >>> 13; return CM_AVC[(h >>> 0) % CM_AVC.length]; };
const cmAv = (p, cls = "") => p && (p.me || p.user_id === frMeId()) ? `<span class="cmav cmavme ${cls}" aria-hidden="true">${cmKet()}</span>`
  : `<span class="cmav ${cls}" style="--avc:${cmAvCol(p && p.user_id)}" aria-hidden="true">${frInit(p)}</span>`;
const cmKet = (cls = "") => typeof pfKettle === "function" ? pfKettle(cls) : "";
const cmMon = () => weekKey(new Date()); // lundi de la semaine, « AAAA-MM-JJ »
const cmMonTs = () => { const d = new Date(cmMon() + "T00:00:00"); return d.getTime(); };
// données lues au serveur (frCall passe toujours par frClean) ; gardées en mémoire seulement
FR.cm = FR.cm || { board: null, defis: null, cmp: {}, t: {}, busy: {} };
function cmLoad(k, fn, args, put) {
  const C = FR.cm; if (C.busy[k] || !navigator.onLine || !frOn() || !FR.me) return;
  if (C.t[k] && Date.now() - C.t[k] < 60000) return; // une fois par minute au plus (et après chaque envoi, voir cmAfter)
  C.busy[k] = 1;
  frCall(fn, args).then(r => { put(r); C.t[k] = Date.now(); }).catch(e => { if (!e || !e.net) put(null, e); C.t[k] = Date.now(); })
    .finally(() => { C.busy[k] = 0; if (S.tab === "amis") frPaint(); });
}
const cmBoard = () => cmLoad("board", "fr_board", { p_monday: cmMon() }, r => { FR.cm.board = r || []; });
const cmDefis = () => cmLoad("defis", "fr_defis", {}, r => { FR.cm.defis = r || []; });
const cmCmp = u => cmLoad("cmp:" + u, "fr_compare", { p_user: u, p_from: dateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)) }, r => { FR.cm.cmp[u] = r || []; });
function cmStale() { FR.cm.t = {}; }

// ---------- mes jours (14 derniers) : nombre de séances terminées, repas notés oui/non ----------
// recalculés à chaque fois : une séance annulée, modifiée ou supprimée sort du classement et des défis au prochain envoi
function cmDays() {
  const tk = todayKey(), from = addDays(tk, -13), ses = {}, mins = {};
  workouts().forEach(w => { if (w.live || !w.end || w.end - w.start < CM_MIN) return; const k = dateKey(new Date(w.start)); if (k >= from && k <= tk) { ses[k] = (ses[k] || 0) + 1; mins[k] = (mins[k] || 0) + Math.floor((w.end - w.start) / 60e3); } });
  return [...Array(14)].map((_, i) => { const k = addDays(from, i); return { day: k, seances: Math.min(ses[k] || 0, 6), min: Math.min(mins[k] || 0, 1440), noted: ((day(k) || {}).entries || []).length > 0 }; }); // les minutes : le serveur vérifie aussi les 10 minutes
}
const CM_MIN = 10 * 60e3; // une séance compte dans le classement et les défis à partir de 10 minutes (rangement du 31/12, remplace 15)
const CM_SIG = "muscu_cm_days"; // ce qui a déjà été envoyé (par compte), pour n'envoyer que ce qui change
// « Participer au classement et aux défis » : éteint au départ ; tant qu'il est éteint (et sans groupe), aucun jour ne part
const CM_JOIN_TXT = "Tes amis voient combien de séances tu fais (toutes, même « Moi seul » : juste le nombre) et quels jours tu notes tes repas (oui ou non). Jamais ce que tu manges, tes charges ni le détail de tes séances. Tu peux l'éteindre quand tu veux : tes jours sont alors retirés et tes défis s'arrêtent (tes groupes voient toujours tes séances).";
const cmBoardOn = () => !!(FR.me && FR.me.prefs && FR.me.prefs.board === true);
const cmInGroup = () => (FR.cm.groups || []).some(g => g.role === "admin" || g.role === "member");
function cmJoinH(what) {
  return `<div class="card cmhello cmjoin">${cmKet("big")}<p class="b cmht">Participer au classement et aux défis</p><p class="xs mut">${esc(CM_JOIN_TXT)}</p>
    <button class="cmbig" data-act="cmJoin">Participer</button><p class="xs mut cmnever">${what === "defis" ? "Sans ça, pas de défi à deux." : "Sans ça, tu n'apparais pas dans le classement."}</p></div>`;
}
function cmBoardSet(on) {
  const pr = Object.assign({}, (FR.me && FR.me.prefs) || {}, { board: !!on }); if (FR.me) FR.me.prefs = pr;
  const a = frLS.get(CM_SIG, null); if (a && a[frMeId()]) { delete a[frMeId()]; frLS.set(CM_SIG, a); } // tout repartira au prochain envoi
  frQueue("fr_set_prefs", { p_prefs: pr }, "prefs", true); frCacheSave(); cmStale();
}
async function cmSyncDays() {
  if (!frOn() || !FR.me || !navigator.onLine || FR.cm.syncing) return;
  if (!cmBoardOn() && !cmInGroup()) return;
  const me = frMeId(), all = cmDays(), sent = (frLS.get(CM_SIG, {}) || {})[me] || {};
  const ch = all.filter(d => sent[d.day] !== `${d.seances}|${d.noted ? 1 : 0}`);
  if (!ch.length) return;
  FR.cm.syncing = true;
  try {
    await frCall("fr_day_set", { p_days: ch });
    const m = frLS.get(CM_SIG, {}) || {}, mine = {}; all.forEach(d => { mine[d.day] = `${d.seances}|${d.noted ? 1 : 0}`; }); m[me] = mine; frLS.set(CM_SIG, m);
    cmStale(); if (S.tab === "amis") frPaint();
  } catch (e) {} finally { FR.cm.syncing = false; }
}

// ---------- l'écran ----------
const cmFolderH = cur => `<div class="cmtabs" role="tablist">${CM_TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" class="cmtab${k === cur ? " on" : ""}" data-act="cmTab" data-v="${k}">${cmSvg(k)}<span>${l}</span></button>`).join("")}</div>`;
function cmView() {
  const head = pfHeadHTML("amis");
  if (frAvail() && frOn() && FR.ageNo) return head + cmFolderH("amis") + `<div class="cmpage" role="tabpanel">${cmAgeAskH()}</div>`; // le serveur demande l'âge
  if (!frAvail() || !frOn()) { const t = CM_TABS.some(x => x[0] === S.cmT) ? S.cmT : "amis"; return head + cmFolderH(t) + `<div class="cmpage" role="tabpanel">${cmGateH(t, frAvail())}</div>`; }
  const pg = h => head + cmFolderH("amis") + `<div class="cmpage" role="tabpanel">${h}</div>`; // les quatre onglets restent en haut
  if (FR.me === undefined) { frKick(); return pg(`<div class="card"><p class="sm">${!navigator.onLine ? "Connecte-toi à internet pour créer ton profil Amis (une seule fois)." : FR.err ? esc(FR.err) : "Chargement…"}</p>${FR.err && navigator.onLine ? `<button class="sec small" data-act="frRetry">Réessayer</button>` : ""}</div>`); }
  if (!FR.me) return pg(`<div class="card cmhello">${cmKet("big")}<p class="b">Crée ton profil Amis</p><p class="xs mut">Un prénom et un pseudo. Tes amis acceptés voient seulement ce que tu choisis.</p><button class="cmbig" data-act="cmSetup">Créer mon profil</button></div>`);
  setTimeout(cmSyncDays, 0);
  if (S.cmAfter) { const a = S.cmAfter; S.cmAfter = ""; S.cmT = "amis"; if (a === "code") S.cmCodeOpen = true; else setTimeout(() => a === "qr" ? ACT.frQRShow() : ACT.frInvite(), 50); } // ce qu'on avait touché avant de créer son profil
  if (S.cmFeed) return head + frFeedH().replace('data-act="amisBack"', 'data-act="cmFeedX"'); // le fil complet (lot 2) : publications, commentaires, Copier
  if (S.cmU) { const p = FR.people[S.cmU]; if (p && p.status === "friends") return head + cmUserH(S.cmU); S.cmU = null; }
  const t = CM_TABS.some(x => x[0] === S.cmT) ? S.cmT : "amis";
  const body = t === "classement" ? (cmBoardOn() ? cmBoardH() : cmJoinH("classement")) : t === "defis" ? (cmBoardOn() ? cmDefisH() : cmJoinH("defis")) : t === "groupes" ? cmGroupsH() : cmAmisH();
  return head + frOffH() + cmFolderH(t) + `<div class="cmpage" role="tabpanel">${body}</div>`;
}
// Communauté toujours visible (demande du propriétaire du projet, 31/12) : les quatre onglets, même sans compte ou sans Amis activé.
// Sans compte : « Créer mon compte ». Compte sans Amis : « Envoyer un lien », « Mon QR code », « J'ai un code » ; toucher l'un d'eux
// demande d'abord le strict nécessaire (prénom et identifiant), puis fait ce qui a été touché. Rien n'est partagé avant.
// une phrase par onglet, sans mot de la partie cachée (mode nutrition seule ou muscu seule)
function cmWhy(t) { const M = typeof appMode === "function" ? appMode() : "both";
  return { classement: "Ta semaine face à tes amis : " + (M === "nutri" ? "un point par jour noté." : M === "muscu" ? "un point par séance." : "un point par séance et par jour noté."),
    defis: "Un objectif à deux ou à plusieurs, pour se motiver.", groupes: (M === "nutri" ? "Se motiver ensemble" : "S'entraîner ensemble") + " : un groupe, un rendez-vous, un défi." }[t]; }
function cmGateH(t, acc) {
  const why = cmWhy(t), tit = why ? (CM_TABS.find(x => x[0] === t) || [])[1] : acc ? "Ajoute ton premier ami" : "Ajoute tes amis";
  if (!acc) return `<div class="card cmhello">${cmKet("big")}<p class="b cmht">${tit}</p><p class="xs mut">${why ? `${why} ` : ""}Il te faut un compte, pour qu'ils te retrouvent.</p><button class="cmbig" data-act="cmAccount">Créer mon compte</button></div>`;
  if (cmAgeSt() === "wait") return cmAgeWaitH(); // pas encore l'âge : Amis fermé, tout le reste marche
  if (why) return `<div class="card cmhello">${cmKet("big")}<p class="b cmht">${tit}</p><p class="xs mut">${why}</p><button class="cmbig" data-act="cmTab" data-v="amis">Ajouter mon premier ami</button></div>`;
  return `<div class="card cmhello">${cmKet("big")}<p class="b cmht">${tit}</p><p class="xs mut">Il verra seulement ce que tu choisis.</p>
    <button class="cmbig" data-act="cmStartGo" data-v="link">Envoyer un lien</button><button class="sec cmbig2" data-act="cmStartGo" data-v="qr">Mon QR code</button><button class="ghost cmbig2 cmhavecode" data-act="cmStartGo" data-v="code">J'ai un code</button>
    <p class="xs mut cmnever">Avant, tu choisis un prénom et un identifiant. Rien n'est partagé sans ton accord.</p></div>`;
}
// premier jour : un seul grand bouton (maquette « Invite ton premier ami »)
function cmHelloH(off) {
  return `<div class="card cmhello">${cmKet("big")}<p class="b cmht">Invite ton premier ami</p><p class="xs mut">Il verra seulement ce que tu choisis.</p>
    <button class="cmbig" data-act="${off ? "cmStart" : "frInvite"}">${off ? "Commencer" : "Envoyer un lien"}</button>${off ? `<p class="xs mut cmnever">Facultatif et jamais public. Tu peux l'arrêter quand tu veux.</p>` : `<button class="sec cmbig2" data-act="frQRShow">Mon QR code</button>${cmCodeH()}`}</div>`;
}
// inviter : lien, QR, code à 6 lettres facile à copier ; entrer le code d'un ami
function cmCodeH() {
  const code = (FR.me && FR.me.code) || "";
  return `<details class="cmenter"${S.frPrefill || S.cmCodeOpen ? " open" : ""}><summary class="sm">J'ai un code</summary>
    <div class="xs mut cmcl">Mon code, à donner à un ami</div>
    <div class="row between"><button class="cmcode" data-act="cmCopy" aria-label="Copier mon code ${esc(code.split("").join(" "))}">${esc(code)}</button><button class="sec small" data-act="cmCopy">Copier</button></div>
    <div class="xs mut cmcl">Le code d'un ami</div><div class="row" style="gap:8px">
      <input id="frCode" maxlength="12" placeholder="6 lettres" autocapitalize="characters" autocomplete="off" spellcheck="false" style="flex:1" value="${esc(S.frPrefill || "")}"><button data-act="frAdd">Ajouter</button></div>
    <button class="ghost small cmnew" data-act="cmNewCode">${S.cmNewOk ? "Confirmer : l'ancien code ne marchera plus" : "Changer de code"}</button></details>`;
}
// avec des amis : la même invitation, repliée sous « ＋ Inviter un ami »
function cmInviteH() {
  return `<div class="card cminv"><button class="cmbig" data-act="frInvite">Envoyer un lien</button><button class="sec cmbig2" data-act="frQRShow">Mon QR code</button>${cmCodeH()}</div>`;
}
// demandes reçues : Accepter / Refuser (le refus n'est jamais annoncé)
function cmReqH() {
  const rq = frRequests(); if (!rq.length) return "";
  return `<h3 class="hsec cmsec">Demandes</h3><div class="card">${rq.map(p => `<div class="fr-person2">${cmAv(p)}<div class="grow"><div class="sm b">${esc(frVu(p))}</div><div class="xs mut">@${esc(frMot(p.pseudo))}${p.mutual ? ` · ${frPl(p.mutual, "ami en commun", "amis en commun")}` : ""}</div></div>
    <button class="small" data-act="frAnswer" data-v="${p.user_id}" data-ok="1">Accepter</button><button class="sec small" data-act="frAnswer" data-v="${p.user_id}" data-ok="" aria-label="Refuser ${esc(frVu(p))}">Refuser</button><button class="ghost small fr-more" data-act="frModOpen" data-k="q${p.user_id}" aria-label="Signaler ou bloquer ${esc(frVu(p))}">⋯</button></div>${S.frMod === "q" + p.user_id ? frModH({ k: "q" + p.user_id, u: p.user_id, name: frName(p) }) : ""}`).join("")}
    <p class="xs mut" style="margin:6px 0 0">Il n'est jamais prévenu d'un refus.</p></div>`;
}
// une case de la semaine : séance = les muscles travaillés, repas = la photo du plat (sinon une fourchette)
function cmMuscKeys(groups) { if (typeof MUSCLES === "undefined") return []; const g = new Set(groups || []); return Object.keys(MUSCLES).filter(k => g.has(MUSCLES[k][1])); }
// une seule face du petit corps (celle où il a le plus travaillé), pour qu'il remplisse la case
function cmBodyH(m) {
  const n = L => (typeof L !== "undefined" ? L : []).filter(x => m.includes(x[0])).length, back = n(typeof MUSC_BACK !== "undefined" ? MUSC_BACK : []) > n(typeof MUSC_FRONT !== "undefined" ? MUSC_FRONT : []);
  return muscleSVG(m, [], [], true).replace(/viewBox="0 0 210 196" style="[^"]*"/, `viewBox="${back ? 110 : 0} 0 100 196"`);
}
function cmTileH(s) {
  const t = Date.parse(s.created_at) || 0, P = s.payload || {}, ts = s.kind === "workout" && P.start ? P.start : t, dl = cmDayL(ts);
  if (s.kind === "workout") { const m = cmMuscKeys(P.muscles); return `<button class="cmtile cmtw" data-act="frComments" data-v="${s.id}" aria-label="${esc(frTitre(s) || "Séance")}, ${dl}">${m.length && typeof muscleSVG === "function" ? cmBodyH(m) : `<svg viewBox="0 0 24 24" class="cmti">${typeof ICONS !== "undefined" ? ICONS.workout : ""}</svg>`}<i>${dl}</i></button>`; }
  const img = s.photo ? frPhotoURL(s.photo) : "";
  return `<button class="cmtile cmtm" data-act="frComments" data-v="${s.id}" aria-label="${esc(frTitre(s) || "Repas")}, ${dl}">${img ? `<img src="${esc(img)}" alt="">` : `<span class="cmti">${typeof PF_FORK !== "undefined" ? PF_FORK : "🍽"}</span>`}<i>${dl}</i></button>`;
}
function cmWeekOf(u) {
  const mon = cmMonTs(), sp = cmSport(), fo = cmFood();
  return (FR.feed || []).filter(s => s.owner === u && (Date.parse(s.created_at) || 0) >= mon && ((sp && s.kind === "workout") || (fo && ["meal", "recipe"].includes(s.kind))));
}
function cmLastShare(u) { return (FR.feed || []).filter(s => s.owner === u && s.kind !== "record").sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0))[0] || null; }
function cmClapH(u, cls) {
  const s = cmLastShare(u); if (!s) return `<button class="ghost cmclap ${cls || ""}" disabled aria-label="Rien à applaudir pour l'instant">👏</button>`;
  const on = s.my_reaction === "👏";
  return `<button class="ghost cmclap ${on ? "on" : ""} ${cls || ""}" data-act="frReact" data-v="${s.id}" data-e="👏" aria-pressed="${on}" aria-label="Bravo à ${esc(frVu(FR.people[u]))}">👏</button>`;
}
function cmAmisH() {
  const fr = frFriends().slice().sort((a, b) => cmWeekOf(b.user_id).length - cmWeekOf(a.user_id).length || frName(a).localeCompare(frName(b), "fr"));
  if (!FR.loaded) frKick();
  if (!fr.length) return cmReqH() + cmHelloH(false);
  const rows = fr.map(p => { const w = cmWeekOf(p.user_id).slice(0, 4), tiles = w.map(cmTileH).join("") + `<span class="cmtile cmt0"></span>`.repeat(4 - w.length);
    return `<div class="cmfr"><button class="cmfrh" data-act="cmUser" data-v="${p.user_id}">${cmAv(p)}<span class="grow"><span class="sm b">${esc(frVu(p))}</span><span class="xs mut">${w.length ? frPl(w.length, "partage", "partages") + " cette semaine" : "Rien partagé cette semaine"}</span></span></button>${cmClapH(p.user_id)}
      <div class="cmtiles">${tiles}</div></div>`; }).join("");
  return cmReqH() + `<div class="card cmlist">${rows}</div>
    <button class="ghost small cmall" data-act="cmFeed">Toutes leurs publications ›</button>
    ${S.cmInv ? cmInviteH() : `<button class="sec cmaddbtn" data-act="cmInv">＋ Inviter un ami</button>`}
    <p class="xs mut cmnever">Jamais partagés : poids, mensurations, photos du corps, calories, macros, santé. Ton profil reste privé : seulement tes amis acceptés.</p>`;
}

// ---------- classement de la semaine ----------
function cmRank(list) { // même nombre de points = même place
  const L = list.map(r => Object.assign({ pts: cmPts(r) }, r)).sort((a, b) => b.pts - a.pts || (a.me ? -1 : b.me ? 1 : frName(a).localeCompare(frName(b), "fr")));
  L.forEach((r, i) => { r.place = i && L[i - 1].pts === r.pts ? L[i - 1].place : i + 1; }); return L;
}
function cmBoardH() {
  cmBoard(); const B = FR.cm.board;
  if (B == null) return `<div class="card"><p class="sm mut">${navigator.onLine ? "Chargement…" : "Pas de connexion : le classement revient avec internet."}</p></div>`;
  const L = cmRank(B), what = cmSport() && cmFood() ? "1 point par séance et par jour où tu notes tes repas" : cmSport() ? "1 point par séance" : "1 point par jour où tu notes tes repas";
  if (L.length < 2) return `<div class="card cmhello">${cmKet("big")}<p class="b">Le classement se joue entre amis</p><p class="xs mut">Ajoute un ami pour comparer vos semaines.</p><button class="cmbig" data-act="cmTab" data-v="amis">Inviter un ami</button></div>`;
  const nm = r => r.me ? "Toi" : esc(frVu(r)), pod = [L[1], L[0], L[2]].filter(Boolean);
  const podium = `<div class="card cmdark cmpod"><div class="xs cmpk">Cette semaine</div><div class="cmpodr">${pod.map(r => `<div class="cmpc p${r.place > 3 ? 3 : r.place}${r.me ? " me" : ""}">${cmAv(r)}<div class="sm b cmpn">${nm(r)}</div><div class="cmstep"><b>${r.place}</b><span class="xs">${cmPtsW(r.pts)}</span></div></div>`).join("")}</div></div>`;
  const rest = L.slice(3), me = L.find(r => r.me), far = me && me.place > 3 && L.indexOf(me) > 9;
  const line = r => `<div class="cmrow${r.me ? " me" : ""}"><b class="cmpl">${r.place}</b>${cmAv(r)}<span class="grow sm${r.me ? " b" : ""}">${nm(r)}</span><span class="sm">${cmPtsW(r.pts)}</span></div>`;
  return podium + (rest.length ? `<div class="card cmranks">${rest.slice(0, far ? 9 : rest.length).map(line).join("")}${far ? line(me).replace('class="cmrow me"', 'class="cmrow me cmstick"') : ""}</div>` : "")
    + `<p class="xs mut cmnever">${what}. Seulement entre amis, remis à zéro chaque lundi.</p>`;
}

// ---------- défis à deux ----------
const CM_DK = { seances: ["séance", "séances"], jours: ["jour noté", "jours notés"] };
const cmDw = (d, n) => `${n} ${CM_DK[d.kind][n > 1 ? 1 : 0]}`;
function cmLeft(d) { if (!d.starts) return ""; const end = addDays(d.starts, d.days), n = Math.round((new Date(end + "T00:00:00") - new Date(todayKey() + "T00:00:00")) / 864e5); return n <= 0 ? "terminé" : n === 1 ? "dernier jour" : `encore ${n} jours`; }
const cmKindOk = d => (d.kind === "seances" ? cmSport() : cmFood());
function cmBarH(d) { // une pastille par séance (ou jour noté) de l'objectif : les miennes, les siennes, celles qui restent
  const n = Math.max(d.target, d.my_n + d.his_n), cell = c => `<i class="${c}"></i>`;
  const cells = cell("a").repeat(d.my_n) + cell("b").repeat(d.his_n) + cell("z").repeat(Math.max(0, n - d.my_n - d.his_n));
  return `<div class="cmbar${n > 16 ? " fine" : ""}" role="img" aria-label="Toi ${d.my_n}, ${esc(frVu(d))} ${d.his_n}, objectif ${d.target}">${cells}</div>
    <div class="row between xs cmbarl"><span><i class="dot a"></i>Toi ${d.my_n}</span><span><i class="dot b"></i>${esc(frVu(d))} ${d.his_n}</span><span class="mut">${d.my_n + d.his_n} / ${d.target}</span></div>`;
}
function cmDefiBigH(d) {
  const nm = esc(frVu(d)), done = d.status === "done", won = d.my_n + d.his_n >= d.target;
  return `<div class="card cmdefi"><div class="cmkets">${cmKet("cmk1")}${cmKet("cmk2")}</div><div class="cmdb">
    <div class="b cmdt">Toi et ${nm}</div><div class="sm mut">${cmDw(d, d.target)} à deux · ${done ? (won ? "réussi 🎉" : "terminé") : esc(cmLeft(d))}</div>${cmBarH(d)}
    ${done ? "" : `<div class="row cmacts"><button class="grow" data-act="cmCheer" data-v="${d.other}">Encourager ${nm}</button><button class="ghost small" data-act="cmDefiStop" data-v="${d.id}">${S.cmStop === d.id ? "Confirmer l'arrêt" : "Arrêter"}</button></div>`}</div></div>`;
}
function cmDefiRowH(d) {
  const nm = esc(frVu(d));
  if (d.status === "pending" && !d.mine) return `<div class="cmrow cmdrow"><span class="grow"><span class="sm b">${nm} te lance un défi</span><span class="xs mut">${cmDw(d, d.target)} à deux en ${d.days} jours</span></span>
    <button class="small" data-act="cmDefiOk" data-v="${d.id}" data-ok="1">Accepter</button><button class="sec small" data-act="cmDefiOk" data-v="${d.id}" data-ok="">Refuser</button></div>`;
  if (d.status === "pending") return `<div class="cmrow cmdrow"><span class="grow"><span class="sm b">${cmDw(d, d.target)} avec ${nm}</span><span class="xs mut">En attente de sa réponse</span></span><button class="ghost small" data-act="cmDefiStop" data-v="${d.id}">${S.cmStop === d.id ? "Confirmer" : "Annuler"}</button></div>`;
  return `<div class="cmrow cmdrow"><span class="grow"><span class="sm b">${cmDw(d, d.target)} avec ${nm}</span><span class="xs mut">${d.status === "done" ? (d.my_n + d.his_n >= d.target ? "Réussi 🎉" : "Terminé") : esc(cmLeft(d))}</span></span><b class="sm">${d.my_n + d.his_n}/${d.target}</b>
    ${d.status === "active" ? `<button class="ghost small" data-act="cmDefiStop" data-v="${d.id}">${S.cmStop === d.id ? "Confirmer" : "Arrêter"}</button>` : ""}</div>`;
}
function cmDefisH() {
  cmDefis(); const D = FR.cm.defis;
  if (D == null) return `<div class="card"><p class="sm mut">${navigator.onLine ? "Chargement…" : "Pas de connexion : les défis reviennent avec internet."}</p></div>`;
  const L = D.filter(cmKindOk), big = L.find(d => d.status === "active") || L.find(d => d.status === "done"), rest = L.filter(d => d !== big);
  const can = frFriends().length > 0;
  return (big ? cmDefiBigH(big) : `<div class="card cmhello">${cmKet("big")}<p class="b">Un défi à deux</p><p class="xs mut">Choisis un ami et un objectif pour la semaine : vous avancez ensemble.</p></div>`)
    + (rest.length ? `<div class="card cmranks">${rest.map(cmDefiRowH).join("")}</div>` : "")
    + `<button class="cmbig" data-act="cmDefiNew"${can ? "" : " disabled"}>Lancer un défi</button>${can ? "" : `<p class="xs mut cmnever">Ajoute d'abord un ami.</p>`}`;
}
// feuille « Lancer un défi » : l'ami, le type (selon le mode), l'objectif ; 7 jours à partir de son oui
const CM_TG = { seances: [4, 6, 8, 12], jours: [6, 8, 10, 14] };
function cmDefiSheet() {
  const F = S.cmD || {}, fr = frFriends(), kinds = [cmSport() && ["seances", "Séances"], cmFood() && ["jours", "Repas notés"]].filter(Boolean);
  const k = kinds.some(x => x[0] === F.kind) ? F.kind : kinds[0][0], tg = CM_TG[k].includes(F.target) ? F.target : CM_TG[k][1];
  return `<h2>Lancer un défi</h2><div class="sm" style="margin:8px 0 6px">Avec qui ?</div>
    <div class="chips">${fr.map(p => `<button class="chip ${F.to === p.user_id ? "on" : ""}" data-act="cmDSet" data-k="to" data-v="${p.user_id}">${esc(frVu(p))}</button>`).join("")}</div>
    ${kinds.length > 1 ? `<div class="sm" style="margin:12px 0 6px">Le défi</div><div class="chips">${kinds.map(([v, l]) => `<button class="chip ${k === v ? "on" : ""}" data-act="cmDSet" data-k="kind" data-v="${v}">${l}</button>`).join("")}</div>` : ""}
    <div class="sm" style="margin:12px 0 6px">À deux, en 7 jours</div><div class="chips">${CM_TG[k].map(n => `<button class="chip ${tg === n ? "on" : ""}" data-act="cmDSet" data-k="target" data-v="${n}">${cmDw({ kind: k }, n)}</button>`).join("")}</div>
    <p class="xs mut">Vos ${k === "seances" ? "séances" : "jours notés"} s'additionnent. Il voit seulement le nombre, jamais le détail.</p>
    <button style="width:100%;margin-top:10px" data-act="cmDefiSend"${F.to ? "" : " disabled"}>Envoyer le défi</button>`;
}

// ---------- groupes : lot E du rangement, plus bas (cmGroupsH) ----------

// ---------- page d'un ami : deux blasons face à face, puis la comparaison ----------
function cmUserH(u) {
  const p = FR.people[u], nm = esc(frVu(p)); cmCmp(u);
  if (!FR.own[u] && !S["frL" + u]) { S["frL" + u] = 1; frLoadShares(u).then(() => { S["frL" + u] = 0; }); }
  const C = FR.cm.cmp[u], mi = C && C.find(r => r.user_id === frMeId()), hi = C && C.find(r => r.user_id === u);
  const bl = typeof rgBlason === "function" && !(typeof rangsHidden === "function" && rangsHidden()) ? rgBlason("bois", "shade") : cmKet();
  const vs = `<div class="card cmdark cmvs"><div class="cmvsc">${bl}<div class="sm b">Toi</div></div><div class="cmvsx">VS</div><div class="cmvsc">${bl}<div class="sm b">${nm}</div></div>
    <p class="xs cmvsn">Les rangs arrivent bientôt</p></div>`;
  const row = (lab, a, b, fmt) => `<div class="cmcmp"><span class="sm">${lab}</span><b class="${a > b ? "up" : ""}">${a == null ? "—" : fmt(a)}</b><b class="${b > a ? "up" : ""}">${b == null ? "—" : fmt(b)}</b></div>`;
  const nb = x => String(x);
  let rows = "";
  if (cmSport()) {
    const mine = frMyBests(), { out: his, hidden } = frHisBests(u), mineHid = !frLoads();
    const ids = Object.keys(his).filter(x => mine[x] && !/^(machine|poulie)$/.test(his[x].eq || frEq(x))).sort((a, b) => (his[b].e1 || 0) - (his[a].e1 || 0)).slice(0, 3);
    if (!hidden && !mineHid) rows += ids.map(x => row(esc(pgKnownExName(x, his[x].name)), r0(mine[x].e1), r0(his[x].e1), frKg)).join("");
    rows += row("Séances ce mois-ci", mi ? mi.seances : null, hi ? hi.seances : null, nb);
  }
  if (cmFood()) rows += row("Jours notés ce mois-ci", mi ? mi.jours : null, hi ? hi.jours : null, nb);
  return frHeadH(frBack("cmUserBack", nm), "", `<button class="ghost fr-more" data-act="frUserMenu" data-v="${u}" aria-label="Plus d'options pour ${nm} : retirer, bloquer, signaler">⋯</button>`) + frOffH() + vs
    + `<div class="card cmcmpc"><div class="cmcmp cmcmph"><span></span><b>Toi</b><b>${nm}</b></div>${rows}
      ${cmSport() ? `<p class="xs mut" style="margin:6px 0 0">Charges : 1RM estimé sur les exercices en commun (pas les machines). Sans charges si l'un de vous les cache.</p>` : ""}</div>`
    + `<div class="row cmacts"><button class="grow" data-act="cmDefiNew" data-v="${u}">Le défier</button>${cmClapH(u, "cmclapbig")}</div>
    <button class="ghost small" style="width:100%" data-act="frUser" data-v="${u}">Ses publications ›</button>`;
}

// ---------- les actions ----------
Object.assign(ACT, {
  cmTab: el => { S.cmT = el.dataset.v; S.cmU = null; S.cmFeed = false; S.cmStop = null; if (S.cmT !== "amis") S.cmInv = false; render(); },
  cmStart: () => { S.cmBack = true; ACT.frEnable(); },
  cmStartGo: el => { S.cmAfter = el.dataset.v || ""; ACT.cmStart(); },
  cmAccount: () => { if (typeof rgGo === "function") rgGo("compte"); else toast("Crée ton compte dans Réglages › Compte et données"); },
  cmSetup: () => { S.cmBack = true; ACT.frGo({ dataset: { v: "setup" } }); },
  cmFeed: () => { S.cmFeed = true; render(); window.scrollTo(0, 0); },
  cmFeedX: () => { S.cmFeed = false; render(); window.scrollTo(0, 0); },
  frFeedOpen: () => { closeSheet(); S.cmFeed = true; S.cmU = null; ACT.tab({ dataset: { v: "amis" } }); window.scrollTo(0, 0); }, // « Communauté › » de Mon profil : le fil complet
  cmInv: () => { S.cmInv = true; render(); },
  cmCopy: async () => {
    const c = FR.me && FR.me.code; if (!c) return;
    try { await navigator.clipboard.writeText(c); toast("Code copié ✓"); } catch (e) { toast(`Ton code : ${c}`); }
  },
  cmNewCode: async el => {
    if (!S.cmNewOk) { S.cmNewOk = true; render(); return; }
    S.cmNewOk = false; if (!navigator.onLine) { toast("Il faut internet pour changer de code"); render(); return; }
    el.disabled = true;
    try { const c = await frCall("fr_code_new"); if (c) { FR.me.code = c; frCacheSave(); toast("Nouveau code ✓"); } else toast("Réessaie plus tard"); }
    catch (e) { toast(frErr(e)); }
    render();
  },
  cmUser: el => { S.cmU = el.dataset.v; render(); window.scrollTo(0, 0); },
  cmUserBack: () => { S.cmU = null; render(); window.scrollTo(0, 0); },
  cmCheer: el => { // une relance s'il ne s'est pas entraîné depuis 2 jours ; sinon un 👏 sur sa dernière publication
    const u = el.dataset.v, p = FR.people[u], nm = frVu(p);
    if (p && frCanNudge(p) && frNudge(u)) { toast(`${nm} va recevoir : « ${frVu(FR.me)} te motive : on y retourne ? 💪 »`); render(); return; }
    const s = cmLastShare(u);
    if (s && s.my_reaction !== "👏") { ACT.frReact({ dataset: { v: s.id, e: "👏" } }); toast(`👏 envoyé à ${nm}`); return; }
    toast(frNudgedToday(u) || (s && s.my_reaction === "👏") ? `Tu as déjà encouragé ${nm} aujourd'hui` : `${nm} s'est entraîné il y a peu : il est lancé !`);
  },
  cmJoin: () => { cmBoardSet(true); toast("Tu participes au classement et aux défis ✓"); render(); frSoon(0); },
  cmDefiNew: el => { const fr = frFriends(); if (!fr.length) return; if (!cmBoardOn()) { S.cmT = "defis"; S.cmU = null; render(); return; } S.cmD = { to: (el && el.dataset.v) || (fr.length === 1 ? fr[0].user_id : null) }; openSheet(cmDefiSheet); },
  cmDSet: el => { const k = el.dataset.k; S.cmD = Object.assign({}, S.cmD, { [k]: k === "target" ? +el.dataset.v : el.dataset.v }); if (k === "kind") S.cmD.target = null; renderSheet(); },
  cmDefiSend: async el => {
    const F = S.cmD || {}; if (!F.to) return; if (!navigator.onLine) { toast("Il faut internet pour lancer un défi"); return; }
    const kinds = [cmSport() && "seances", cmFood() && "jours"].filter(Boolean), k = kinds.includes(F.kind) ? F.kind : kinds[0], tg = CM_TG[k].includes(F.target) ? F.target : CM_TG[k][1];
    el.disabled = true;
    try { const id = await frCall("fr_defi_new", { p_to: F.to, p_kind: k, p_target: tg, p_days: 7 }); if (!id) throw new Error("défi refusé");
      S.cmD = null; closeSheet(); toast(`Défi envoyé à ${frVu(FR.people[F.to])} ✓`); S.cmT = "defis"; S.cmU = null; cmStale(); render(); }
    catch (e) { el.disabled = false; toast(/refus/.test(String(e && e.message)) ? "Ce défi n'est pas possible (trop de défis en cours ?)" : frErr(e)); }
  },
  cmDefiOk: async el => {
    const id = el.dataset.v, ok = !!el.dataset.ok; if (!navigator.onLine) { toast("Il faut internet pour répondre"); return; }
    el.disabled = true;
    try { await frCall("fr_defi_answer", { p_id: id, p_ok: ok, p_day: todayKey() }); toast(ok ? "C'est parti ! 💪" : "Défi refusé"); FR.cm.defis = (FR.cm.defis || []).filter(d => ok || d.id !== id); cmStale(); }
    catch (e) { toast(frErr(e)); }
    render();
  },
  cmDefiStop: async el => {
    const id = el.dataset.v; if (S.cmStop !== id) { S.cmStop = id; render(); return; }
    S.cmStop = null; if (!navigator.onLine) { toast("Il faut internet pour arrêter un défi"); render(); return; }
    try { await frCall("fr_defi_stop", { p_id: id }); FR.cm.defis = (FR.cm.defis || []).filter(d => d.id !== id); toast("Défi arrêté"); cmStale(); }
    catch (e) { toast(frErr(e)); }
    render();
  }
});
// le profil Amis créé depuis la Communauté revient à la Communauté
(function () {
  const sp = ACT.frSaveProfile;
  ACT.frSaveProfile = async function () { const r = await sp.apply(this, arguments); if (S.cmBack && FR.me) { S.cmBack = false; S.tab = "amis"; S.frV = ""; render(); window.scrollTo(0, 0); } return r; };
  const hm = ACT.frHome; ACT.frHome = function () { if (S.cmBack) { S.cmBack = false; S.tab = "amis"; S.frV = ""; render(); window.scrollTo(0, 0); return; } return hm.apply(this, arguments); }; // ‹ du profil Amis : retour à la Communauté
  const ur = ACT.frUnfriend; ACT.frUnfriend = function (el) { const r = ur.apply(this, arguments); if (S.cmU && (FR.people[S.cmU] || {}).status !== "friends") S.cmU = null; return r; };
  const bl = ACT.frBlock; ACT.frBlock = function (el) { const r = bl.apply(this, arguments); if (S.cmU && (FR.people[S.cmU] || {}).status !== "friends") { S.cmU = null; render(); } cmStale(); return r; };
})();
// après chaque échange avec le serveur : mes jours, puis le classement et les défis relus
(function () {
  const af = frAfterFlush;
  frAfterFlush = async function () { const r = await af.apply(this, arguments); await cmSyncDays(); return r; };
  // fin de séance : mes jours partent une fois passé le délai « Annuler » (10 secondes)
  const fw = ACT.finishW; if (typeof fw === "function") ACT.finishW = function () { const r = fw.apply(this, arguments); setTimeout(() => { cmSyncDays(); }, 11000); return r; };
  // la carte foncée (podium, face à face) : couleur du thème, jamais perdue
  if (typeof dsAfter === "function") { const d0 = dsAfter; dsAfter = function () { const r = d0.apply(this, arguments); try { if (S.tab === "amis" && typeof DS !== "undefined" && DS.on) document.querySelectorAll("#app .cmdark").forEach(h => h.classList.add("ds-hero")); } catch (e) {} return r; }; }
})();
// « J'ai un code » reste ouvert si l'écran se redessine (Changer de code, Copier)
document.addEventListener("toggle", e => { if (e.target && e.target.classList && e.target.classList.contains("cmenter")) S.cmCodeOpen = e.target.open; }, true);
// la page Communauté du Profil (S.tab « amis ») : remplace celle d'avant
(function () { const v0 = viewAmis; viewAmis = function () { return S.tab === "amis" ? cmView() : v0.apply(this, arguments); }; })();

// ===================== LOT D (rangement du 31/12, maquettes 12, 17, 18) =====================
// Onglet Amis = le fil : grande photo (ou les muscles travaillés s'il n'y a pas de photo), le titre, « Copier » et 👏.
// « Copier » : un seul bouton. « Ajuster » (Pro) ne s'affiche pas tant que le Pro n'existe pas : un appui copie tout de suite,
// on reste où on est, le bouton devient « ✓ Copiée », une pastille apparaît sur l'onglet concerné (Séance ou Nutrition),
// et une séance copiée attend sous « Prochaine séance » dans l'onglet Séance.
// La semaine de chacun en images (lot 3) est gardée sur la page de l'ami.
const CM_CP = "muscu_cm_copied", CM_BADGE = "muscu_cm_badge", CM_CP_DAYS = 3;
// rangés par compte (deux comptes sur le même téléphone ne mélangent rien ; effacés avec le compte ou en désactivant Amis)
const cmMineGet = k => ((frLS.get(k, {}) || {})[frMeId()]) || {};
function cmMineSet(k, v) { const a = frLS.get(k, {}) || {}; a[frMeId()] = v; frLS.set(k, a); }
function cmForgetMine() { const me = frMeId(); [CM_CP, CM_BADGE, CM_SIG].forEach(k => { const a = frLS.get(k, null); if (a && a[me]) { delete a[me]; frLS.set(k, a); } }); }
const cmCopiedAll = () => cmMineGet(CM_CP);
const cmCopied = id => cmCopiedAll()[id] || null;
const cmTabOf = kind => (["workout", "program"].includes(kind) ? "workout" : "nutrition");
function cmPostList() {
  const sp = cmSport(), fo = cmFood(), me = frMeId();
  return (FR.feed || []).filter(s => s.owner !== me && !s.mine && s.kind !== "record" && ((sp && ["workout", "program"].includes(s.kind)) || (fo && ["meal", "recipe", "diet"].includes(s.kind))))
    .sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));
}
// les photos d'une publication (3 au plus) : sur la carte, la première et « 1/3 » ; ouverte, toutes, l'une après l'autre
function cmPhotos(s) {
  const L = (s.photos && s.photos.length ? s.photos : s.photo ? [s.photo] : []).slice(0, 3);
  return L.map((path, i) => frPhotoURL(path, s.mine ? (i ? ((s.more || [])[i - 1] || {}).k : s.id) : null)).filter(Boolean);
}
function cmMediaH(s, all) {
  const P = s.payload || {}, ph = cmPhotos(s), n = (s.photos || []).length || (s.photo ? 1 : 0);
  if (ph.length && all && ph.length > 1) return `<span class="cmphs">${ph.map((u, i) => `<img src="${esc(u)}" alt="Photo ${i + 1} sur ${ph.length}">`).join("")}</span>`;
  if (ph.length) return `<img src="${esc(ph[0])}" alt="">${n > 1 ? `<i class="cmphn">1/${n}</i>` : ""}`;
  const m = s.kind === "workout" ? cmMuscKeys(P.muscles) : [];
  if (m.length && typeof muscleSVG === "function") return `<span class="cmpmus">${muscleSVG(m, [], [], true)}</span>`;
  return `<span class="cmpic">${s.kind === "workout" || s.kind === "program" ? `<svg viewBox="0 0 24 24">${typeof ICONS !== "undefined" ? ICONS.workout : ""}</svg>` : typeof PF_FORK !== "undefined" ? PF_FORK : "🍽"}</span>`;
}
function cmCopyBtnH(s, big) {
  if (s.cut || !FR_COPY[s.kind]) return "";
  if (cmCopied(s.id)) return `<button class="cmcp on${big ? " cmcpbig" : ""}" disabled>✓ Copiée</button>`;
  const lab = S.frConfirm === "copy" + s.id ? "Remplacer ma diète ?" : "Copier";
  const sub = s.kind === "workout" ? "Dans mes séances" : s.kind === "program" ? "Dans mes programmes" : s.kind === "diet" ? "Dans mes diètes" : s.kind === "meal" ? "Dans mon journal" : "Dans mes recettes";
  return big ? `<button class="sec cmcp cmcpbig" data-act="frCopy" data-v="${s.id}"><b>${lab}</b><span class="xs">${sub}</span></button>` : `<button class="sec small cmcp" data-act="frCopy" data-v="${s.id}">${lab}</button>`;
}
function cmClapNH(s) {
  const n = +((s.reactions || {})["👏"] || 0), on = s.my_reaction === "👏";
  return `<button class="cmclapn${on ? " on" : ""}" data-act="frReact" data-v="${s.id}" data-e="👏" aria-pressed="${on}" aria-label="Bravo${n ? `, ${n}` : ""}">👏${n ? ` ${n}` : ""}</button>`;
}
function cmPostH(s) {
  const p = FR.people[s.owner] || { user_id: s.owner }, nm = p.name || p.pseudo ? frVu(p) : frVu(s);
  return `<article class="card cmpost"><div class="cmph"><button class="cmfrh" data-act="cmUser" data-v="${esc(s.owner)}">${cmAv(p)}<span class="grow"><span class="sm b">${esc(nm)}</span><span class="xs mut">${esc(frAgo(s.created_at))}</span></span></button>
    <button class="ghost fr-more" data-act="frMenu" data-v="${s.id}" aria-label="Plus d'options : signaler, voir le profil">⋯</button></div>
    <button class="cmpm" data-act="cmPost" data-v="${s.id}" aria-label="Ouvrir : ${esc(frTitre(s))}">${cmMediaH(s)}</button>
    <div class="cmpf"><span class="b grow cmpt">${esc(frTitre(s))}</span>${cmCopyBtnH(s)}${cmClapNH(s)}</div></article>`;
}
// la publication ouverte [10] : le détail (exercices ou ingrédients), puis « Copier » en bas
function cmPostPageH(id) {
  const s = frFind(id); if (!s) { S.cmPost = null; return ""; }
  const P = s.payload || {}, L = s.kind === "recipe" ? P.ings || [] : s.kind === "meal" ? P.items || [] : [];
  const det = L.length ? `<div class="card cmings">${L.map(x => `<div class="cmingr"><span class="grow">${esc(frPlat(x.name))}</span><b>${x.g ? `${r0(+x.g)} g` : ""}</b></div>`).join("")}</div>` : "";
  return frHeadH(frBack("cmPostX", ""), "") + `<div class="cmpopen">${cmMediaH(s, true)}</div>` + (L.length ? `<h1 class="cmptitle">${esc(frTitre(s))}</h1><p class="sm mut cmpsub">De ${esc(frVu(FR.people[s.owner]) || frVu(s))}${s.summary ? ` · ${esc(s.summary)}` : ""}</p>` : frCardH(s, { noActs: true })) + det
    + `<div class="cmpbtm">${cmCopyBtnH(s, true)}</div>
    <button class="ghost small" style="width:100%" data-act="frComments" data-v="${s.id}">💬 Commentaires</button>`;
}
function cmFeedTabH() {
  const L = cmPostList(), fr = frFriends();
  if (!FR.loaded) frKick();
  if (!fr.length) return cmReqH() + cmHelloH(false);
  const shown = L.slice(0, 20);
  // mes amis en une rangée (la liste du lot 3, gardée) : on touche un ami pour voir sa page, sa semaine et le défier
  const strip = `<div class="cmstrip" role="list" aria-label="Mes amis">${fr.slice().sort((x, y) => frName(x).localeCompare(frName(y), "fr")).map(p => `<div class="cmfr cmfrs" role="listitem"><button class="cmfrh" data-act="cmUser" data-v="${p.user_id}">${cmAv(p)}<span class="xs">${esc(frVu(p))}</span></button></div>`).join("")}</div>`;
  return cmReqH() + strip + (shown.length ? shown.map(cmPostH).join("") : `<div class="card"><p class="sm mut">Tes amis n'ont encore rien publié.</p></div>`)
    + `<button class="ghost small cmall" data-act="cmFeed">Toutes leurs publications ›</button>
    ${S.cmInv ? cmInviteH() : `<button class="sec cmaddbtn" data-act="cmInv">＋ Inviter un ami</button>`}
    <p class="xs mut cmnever">Jamais partagés : poids, mensurations, photos du corps, calories, macros, santé. Ton profil reste privé : seulement tes amis acceptés.</p>`;
}
// la semaine de l'ami en images (lot 3), sur sa page
function cmWeekTilesH(u) {
  const w = cmWeekOf(u).slice(0, 4); if (!w.length) return "";
  return `<div class="card cmlist"><div class="sm b" style="margin-bottom:6px">Sa semaine</div><div class="cmtiles">${w.map(cmTileH).join("")}${`<span class="cmtile cmt0"></span>`.repeat(4 - w.length)}</div></div>`;
}
(function () {
  const u0 = cmUserH; cmUserH = function (u) { const h = u0.apply(this, arguments), i = h.indexOf('<div class="card cmcmpc">'); return i < 0 ? h : h.slice(0, i) + cmWeekTilesH(u) + h.slice(i); };
  cmAmisH = cmFeedTabH;
  const v0 = cmView; cmView = function () { if (S.cmPost && frOn() && FR.me) { const h = cmPostPageH(S.cmPost); if (h) return pfHeadHTML("amis") + h; } return v0.apply(this, arguments); };
  // Copier : on reste où on est, « ✓ Copiée », pastille sur l'onglet, séance en attente sous « Prochaine séance »
  const cp0 = ACT.frCopy;
  ACT.frCopy = function (el) {
    const s = frFind(el.dataset.v); if (!s || s.cut || cmCopied(s.id)) return cp0.apply(this, arguments);
    const before = new Set(Object.keys(typeof program === "function" ? program() : {}));
    frApply.ok = false; const r = cp0.apply(this, arguments);
    if (S.frConfirm === "copy" + s.id) return r; // diète : on attend « Remplacer ma diète ? »
    if (!frApply.ok) { render(); return r; } // copie refusée (plus de place…) : pas de « ✓ Copiée »
    const added = Object.keys(typeof program === "function" ? program() : {}).find(n => !before.has(n));
    const all = cmCopiedAll(); all[s.id] = { t: Date.now(), kind: s.kind, name: added || s.title || "", from: frName(FR.people[s.owner]) || frName(s) || "" }; cmMineSet(CM_CP, all);
    const b = cmMineGet(CM_BADGE), tb = cmTabOf(s.kind); b[tb] = (b[tb] || 0) + 1; cmMineSet(CM_BADGE, b);
    render(); return r;
  };
  // la pastille : sur le bouton de la barre, effacée quand on ouvre l'onglet (la barre elle-même ne change pas)
  const NUT = ["nutrition", "today", "fridge", "recipes", "cuisine"];
  const r0 = render; render = function () {
    const b = cmMineGet(CM_BADGE); let ch = false;
    if (S.tab === "workout" && b.workout) { b.workout = 0; ch = true; } if (NUT.includes(S.tab) && b.nutrition) { b.nutrition = 0; ch = true; }
    if (ch) cmMineSet(CM_BADGE, b);
    const out = r0.apply(this, arguments);
    try { ["workout", "nutrition"].forEach(k => { const btn = document.querySelector(`#nav [data-v="${k}"]`); if (!btn) return; let i = btn.querySelector(".cmbadge");
      if (b[k] > 0 && amisOn()) { if (!i) { i = document.createElement("i"); i.className = "cmbadge"; btn.appendChild(i); } i.textContent = b[k] > 9 ? "9+" : String(b[k]); i.setAttribute("aria-label", `${b[k]} nouveau${b[k] > 1 ? "x" : ""}`); } else if (i) i.remove(); }); } catch (e) {}
    return out;
  };
  // onglet Séance : la séance copiée attend sous « Prochaine séance » (3 jours, tant qu'elle n'est pas faite)
  if (typeof svChooseHTML === "function") {
    const sv0 = svChooseHTML;
    svChooseHTML = function () {
      const h = sv0.apply(this, arguments), P = program(), now = Date.now();
      const W = Object.values(cmCopiedAll()).filter(c => c.kind === "workout" && c.name && P[c.name] && now - c.t < CM_CP_DAYS * 864e5
        && !workouts().some(w => w.name === c.name && w.start >= c.t)).sort((a, b) => b.t - a.t);
      if (!W.length) return h;
      const ago = t => { const m = Math.round((now - t) / 60e3); return m < 2 ? "à l'instant" : typeof frAgo === "function" ? frAgo(new Date(t).toISOString()) : ""; };
      const cards = W.slice(0, 2).map(c => `<button class="svline cmnext" data-act="svPreview" data-v="${esc(c.name)}"><span class="cmnexti" aria-hidden="true"><svg viewBox="0 0 24 24">${typeof ICONS !== "undefined" ? ICONS.workout : ""}</svg></span><span class="grow"><b>${esc(frMot(c.name.replace(/ \(.*\)$/, "")))}${c.from && amisOn() ? `<span>, de ${esc(frMot(c.from))}</span>` : ""}</b><span class="xs mut">Copiée ${esc(ago(c.t))}</span></span><b>›</b></button>`).join("");
      const i = h.indexOf('<button class="svline"');
      return i < 0 ? h + cards : h.slice(0, i) + cards + h.slice(i);
    };
  }
})();
Object.assign(ACT, {
  cmPost: el => { S.cmPost = el.dataset.v; const s = frFind(S.cmPost); if (s && s.cut && !s.mine && navigator.onLine) frLoadShares(s.owner); render(); window.scrollTo(0, 0); },
  cmPostX: () => { S.cmPost = null; render(); window.scrollTo(0, 0); }
});
(function () {
  if (document.getElementById("cmcssD")) return; const st = document.createElement("style"); st.id = "cmcssD";
  st.textContent = `
.cmpost{padding:0;overflow:hidden}.cmph{display:flex;align-items:center;gap:8px;padding:10px 10px 8px 12px}.cmph .cmfrh{flex:1;min-width:0}
.cmpm{display:block;width:100%;padding:0;border:0;border-radius:0;background:var(--u-hero,#1f2a44);aspect-ratio:16/9;overflow:hidden;cursor:pointer;min-height:0}
.cmpm img,.cmpopen img{width:100%;height:100%;object-fit:cover;display:block}
.cmpm:has(.cmpmus),.cmpopen:has(.cmpmus){background:var(--bg)}.cmptitle{margin:4px 0 2px;overflow-wrap:normal;hyphens:auto}.cmpsub{margin:0 0 10px}
.cmpmus{display:flex;height:100%;align-items:center;justify-content:center;padding:8px}.cmpmus svg{height:100%;width:auto;max-width:100%}
.cmpic{display:flex;height:100%;align-items:center;justify-content:center;color:rgba(255,255,255,.85)}.cmpic svg{width:56px;height:56px;fill:none;stroke:currentColor;stroke-width:1.5}
.cmpf{display:flex;align-items:center;gap:8px;padding:10px 12px 12px}.cmpt{font-size:17px;min-width:0;overflow-wrap:anywhere;word-break:normal;hyphens:auto}@media(max-width:374px){.cmdrow>.grow{overflow-wrap:anywhere;hyphens:auto}.cmdrow:has(button+button){flex-wrap:wrap}.cmdrow:has(button+button)>.grow{flex:1 1 100%}}
.cmcp{min-height:44px;border-radius:22px;padding:0 16px;white-space:nowrap}.cmcp.on{background:var(--u-hero,#1f2a44);color:#fff;opacity:1}
.cmclapn{min-height:44px;min-width:44px;border-radius:22px;padding:0 12px;background:var(--chip,rgba(0,0,0,.06));color:var(--txt);white-space:nowrap}.cmclapn.on{box-shadow:inset 0 0 0 2px var(--acc)}
.cmpm,.cmpopen{position:relative}.cmphn{position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.55);color:#fff;font:600 12px/1 system-ui;font-style:normal;padding:5px 8px;border-radius:10px}
.cmphs{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.cmphs img{flex:0 0 100%;scroll-snap-align:center}
.fr-phrow{display:flex;gap:6px;overflow-x:auto}.fr-phrow .fr-phprev{flex:0 0 31%}
.cmpopen{border-radius:16px;overflow:hidden;aspect-ratio:16/10;background:var(--u-hero,#1f2a44);margin:0 0 10px}
.cmstrip{display:flex;gap:6px;overflow-x:auto;margin:0 -4px 10px;padding:0 4px 2px;scrollbar-width:none}.cmstrip::-webkit-scrollbar{display:none}
.cmfrs{flex:none}.cmfrs .cmfrh{display:flex;flex-direction:column;align-items:center;gap:3px;width:68px;min-height:44px;padding:2px;background:none;border:0;color:var(--txt)}.cmfrs .cmfrh .xs{max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmings{padding:4px 12px}.cmingr{display:flex;gap:8px;padding:10px 0;border-bottom:1px solid var(--line)}.cmingr:last-child{border-bottom:0}
.cmpbtm{margin:10px 0}.cmcpbig{width:100%;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
#nav button{position:relative}.cmbadge{position:absolute;top:2px;left:calc(50% + 6px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#c0263b;color:#fff;font:700 11px/18px system-ui;font-style:normal;text-align:center}
.cmnext{display:flex;align-items:center;gap:10px;text-align:left}.cmnexti{width:48px;height:48px;border-radius:12px;background:var(--u-hero,#1f2a44);display:flex;align-items:center;justify-content:center;flex:none}
.cmnexti svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:1.6}.cmnext .grow{display:flex;flex-direction:column;min-width:0}
`; document.head.appendChild(st);
})();

// ===================== lot E du rangement (31/12) : les groupes =====================
// Un nom, une couleur, des amis cochés. Se retrouver (jour, heure, séance, lieu écrit à la main), un défi à plusieurs, des phrases toutes prêtes.
// Le groupe voit : le nombre de séances par jour, si l'on vient, les phrases. Jamais : poids, calories, photos, ce que l'on mange.
const CM_GC = ["#4a5f8a", "#2a8a87", "#7a2840", "#c9a24a", "#5d6b3a", "#8a5aa8", "#b9774a", "#3f7a5a"];
const CM_SAY = ["", "J'arrive", "10 min de retard", "Je suis là", "Bravo !", "Bon courage !", "On remet ça ?"];
const CM_GDAYS = [[7, "1 semaine"], [14, "2 semaines"], [30, "1 mois"]];
FR.cm.groups = FR.cm.groups || null; FR.cm.g = FR.cm.g || {};
const cmGroupsLoad = () => cmLoad("groups", "fr_groups_mine", {}, r => { FR.cm.groups = r || []; });
const cmGroupLoad = id => cmLoad("g:" + id, "fr_group_get", { p_group: id, p_today: todayKey() }, (r, e) => {
  if (r) FR.cm.g[id] = r; else if (e) { delete FR.cm.g[id]; if (S.cmG === id) { S.cmG = null; S.cmGV = ""; } FR.cm.groups = (FR.cm.groups || []).filter(g => g.id !== id); }
});
const cmGCol = g => CM_GC[(g && g.color) || 0] || CM_GC[0];
const cmGMuted = m => !!m && (m === "infinity" || Date.parse(m) > Date.now());
const cmGName = (G, u) => { const m = (G.members || []).find(x => x.user_id === u); return m ? (m.me ? "Toi" : frVu(m)) : "Ancien membre"; };
const cmGAv = (G, u, cls) => { const m = u && (G.members || []).find(x => x.user_id === u); return m ? cmAv(m, cls) : `<span class="cmav cmavold ${cls || ""}" aria-hidden="true">·</span>`; }; // ancien membre : ni nom ni lien
const cmGStack = (G, ids, n) => `<span class="cmgstack">${ids.slice(0, n || 4).map(u => cmGAv(G, u, "sm")).join("")}</span>`;
const cmGIn = G => (G.members || []).filter(m => m.role !== "invited");
function cmGAfter(id) { FR.cm.t["groups"] = 0; if (id) FR.cm.t["g:" + id] = 0; render(); }
const cmGNet = () => { if (navigator.onLine) return true; toast("Il faut internet pour les groupes"); return false; };
const cmDayLbl = (k, long) => { const d = new Date(k + "T00:00:00"), t = todayKey(); if (k === t) return "Aujourd'hui"; if (k === addDays(t, 1)) return "Demain";
  return d.toLocaleDateString("fr-FR", long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "long" }).replace(/^./, c => c.toUpperCase()); };
const cmHour = at => { const [h, m] = at.split(":"); return `${+h} h${m === "00" ? "" : " " + m}`; };

// ----- la liste -----
function cmGroupsH() {
  if (S.cmJoin) return cmGJoinH();
  cmGroupsLoad(); const L = FR.cm.groups;
  if (L == null) return `<div class="card"><p class="sm mut">${navigator.onLine ? "Chargement…" : "Pas de connexion : les groupes reviennent avec internet."}</p></div>`;
  const inv = L.filter(g => g.role === "invited"), mine = L.filter(g => g.role !== "invited");
  const invH = inv.map(g => `<div class="cmrow cmgrow"><span class="cmgsq" style="--gc:${cmGCol(g)}"></span><span class="grow"><span class="sm b">${esc(frMot(g.by) || "Un ami")} t'invite dans ${esc(frMot(g.name))}</span><span class="xs mut">${frPl(g.n, "personne", "personnes")}</span></span>
    <button class="small" data-act="cmGAnswer" data-v="${g.id}" data-ok="1">Rejoindre</button><button class="sec small" data-act="cmGAnswer" data-v="${g.id}" data-ok="" aria-label="Refuser ${esc(frMot(g.name))}">Non</button></div>`).join("");
  const code = `<details class="cmenter"${S.cmGCodeOpen ? " open" : ""}><summary class="sm">J'ai un code de groupe</summary><div class="row" style="gap:8px;margin-top:6px">
    <input id="cmGCode" maxlength="12" placeholder="6 lettres" autocapitalize="characters" autocomplete="off" spellcheck="false" style="flex:1"><button data-act="cmGCodeGo">Voir</button></div></details>`;
  if (!mine.length) return (invH ? `<div class="card cmranks">${invH}</div>` : "") + `<div class="card cmhello">${cmKet("big")}<p class="b cmht">Un groupe pour avancer ensemble</p>
    <p class="xs mut">Un nom, une couleur, des amis. Vous vous retrouvez à la salle ou vous lancez un défi.</p><button class="cmbig" data-act="cmGNew">Créer un groupe</button>${code}</div>`;
  return (invH ? `<div class="card cmranks">${invH}</div>` : "") + `<div class="card cmranks">${mine.map(g => `<button class="cmrow cmgrow cmgbtn" data-act="cmGOpen" data-v="${g.id}"><span class="cmgsq" style="--gc:${cmGCol(g)}"></span>
    <span class="grow"><span class="sm b">${esc(frMot(g.name))}</span><span class="xs mut">${frPl(g.n, "personne", "personnes")}${g.role === "admin" ? " · responsable" : ""}${cmGMuted(g.mute_until) ? " · coupé 🔕" : ""}</span></span><span class="mut">›</span></button>`).join("")}</div>
    <button class="sec cmaddbtn" data-act="cmGNew">＋ Créer un groupe</button>${code}`;
}
// avant d'entrer (lien ou code) : ce que le groupe verra, et ce qu'il ne verra jamais
function cmGJoinH() {
  const P = FR.cm.peek;
  if (!P || P.code !== S.cmJoin) {
    if (!FR.cm.peekBusy && navigator.onLine) { FR.cm.peekBusy = 1; frCall("fr_group_peek", { p_code: S.cmJoin }).then(r => { FR.cm.peek = { code: S.cmJoin, r }; }).catch(e => { FR.cm.peek = { code: S.cmJoin, r: null, err: frErr(e) }; }).finally(() => { FR.cm.peekBusy = 0; render(); }); }
    return `<div class="card"><p class="sm mut">${navigator.onLine ? "Chargement…" : "Connecte-toi à internet pour voir ce groupe."}</p><button class="ghost small" data-act="cmGJoinX">Annuler</button></div>`;
  }
  const g = P.r;
  if (!g) return `<div class="card cmhello">${cmKet("big")}<p class="b">Ce code ne marche plus</p><p class="xs mut">Un lien de groupe marche 7 jours. Demande-en un nouveau.</p><button class="sec cmbig2" data-act="cmGJoinX">Fermer</button></div>`;
  if (g.in) { S.cmJoin = null; S.cmG = g.id; setTimeout(render, 0); return `<div class="card"><p class="sm mut">Tu es déjà dans ce groupe.</p></div>`; }
  const ok = t => `<li class="sm"><span class="cmok">✓</span>${t}</li>`, no = t => `<li class="sm"><span class="cmno">✕</span>${t}</li>`;
  return `<div class="cmgjoin"><span class="cmgbig" style="--gc:${cmGCol(g)}">${esc(frInit({ name: g.by || g.name }))}</span><p class="b cmht">${esc(frMot(g.by) || "Un ami")} t'invite dans<br>${esc(frMot(g.name))}</p><p class="xs mut">${frPl(g.n, "personne", "personnes")}</p></div>
    <div class="card"><p class="sm b" style="margin:0 0 6px">Ils verront</p><ul class="cmglist">${ok("Tes séances, quand tu en finis une (le nombre, pas le détail)")}${ok("Si tu viens au rendez-vous")}${no("Ton poids, tes calories, tes photos")}</ul></div>
    <button class="cmbig" data-act="cmGJoin">Rejoindre</button><button class="sec cmbig2" data-act="cmGJoinX">Non merci</button>`;
}

// ----- la page d'un groupe -----
function cmGroupPageH(id) {
  cmGroupLoad(id); const G = FR.cm.g[id], li = (FR.cm.groups || []).find(g => g.id === id);
  const nm = frMot((G && G.group.name) || (li && li.name)) || "Groupe";
  const back = S.cmGV ? "cmGSub" : "cmGBack";
  const more = G && !S.cmGV ? `<button class="ghost fr-more" data-act="cmGSub" data-v="menu" aria-label="Le groupe : membres, notifications, inviter, quitter">⋯</button>` : "";
  const head = frHeadH(frBack(back, S.cmGV ? "" : ""), `<span class="cmgh"><span class="cmgsq" style="--gc:${cmGCol(G ? G.group : li)}"></span>${esc(S.cmGV === "menu" ? "Le groupe" : S.cmGV === "members" ? "Membres" : S.cmGV === "notif" ? "Notifications" : S.cmGV === "voit" ? "Ce que le groupe voit" : S.cmGV === "edit" ? "Nom et couleur" : nm)}</span>`, more);
  if (!G) return head + `<div class="card"><p class="sm mut">${navigator.onLine ? "Chargement…" : "Pas de connexion : le groupe revient avec internet."}</p></div>`;
  const body = S.cmGV === "menu" ? cmGMenuH(G) : S.cmGV === "members" ? cmGMembersH(G) : S.cmGV === "notif" ? cmGNotifH(G) : S.cmGV === "voit" ? cmGVoitH() : S.cmGV === "edit" ? cmGEditH(G) : cmGMainH(G);
  return head + frOffH() + `<div class="cmgpage">${body}</div>`;
}
function cmGMainH(G) {
  const n = cmGIn(G).length;
  if (!G.meet && !G.defi) return `<div class="card cmhello">${cmKet("big")}<p class="b cmht">Vous êtes ${n}. On fait quoi ?</p>
    <button class="cmgact" style="--gc:#3c4f7a" data-act="cmGMeetNew"><span class="grow"><b>Se retrouver</b><span class="xs">Choisis un jour, chacun dit s'il vient</span></span>›</button>
    <button class="cmgact" style="--gc:#8a2d48" data-act="cmGDefiNew"><span class="grow"><b>Lancer un défi</b><span class="xs">Un but à plusieurs, sur quelques jours</span></span>›</button>
    <p class="xs mut">Tu peux faire les deux, ou rien du tout.</p></div>${cmGSaysH(G)}${cmGWeekH(G)}`;
  return (G.meet ? cmGMeetH(G) : "") + (G.defi ? cmGDefiH(G) : "")
    + `<div class="row cmgmore">${G.meet ? "" : `<button class="sec grow" data-act="cmGMeetNew">Se retrouver</button>`}${G.defi ? "" : `<button class="sec grow" data-act="cmGDefiNew">Lancer un défi</button>`}</div>`
    + cmGSaysH(G) + cmGWeekH(G);
}
function cmGMeetH(G) {
  const M = G.meet, me = frMeId(), mine = (M.answers.find(a => a.user_id === me) || {}).answer, yes = M.answers.filter(a => a.answer === "yes").map(a => a.user_id);
  const maybe = M.answers.filter(a => a.answer === "maybe").length;
  const b = (v, l) => `<button class="cmgrsvp${mine === v ? " on" : ""}" data-act="cmGRsvp" data-v="${v}" aria-pressed="${mine === v}">${l}</button>`;
  return `<div class="card cmdark cmgmeet"><div class="xs">${esc(cmDayLbl(M.day))}, ${cmHour(M.at)}${M.weekly ? " · chaque semaine" : ""}</div>
    <div class="b cmgmt">${esc(frMot(M.session) || "Séance ensemble")}</div>${M.place ? `<div class="xs">📍 ${esc(frMot(M.place))}</div>` : ""}
    <div class="row cmgwho">${cmGStack(G, yes)}<span class="xs">${yes.length ? frPl(yes.length, "vient", "viennent") : "Personne pour l'instant"}${maybe ? ` · ${maybe} peut-être` : ""}</span></div>
    <div class="row cmgrs">${b("yes", "Je viens")}${b("maybe", "Peut-être")}${b("no", "Non")}</div></div>
    ${S.cmGMeetAll ? `<div class="card cmranks">${cmGIn(G).map(m => { const a = (M.answers.find(x => x.user_id === m.user_id) || {}).answer;
      return `<div class="cmrow">${cmAv(m)}<span class="grow sm">${esc(m.me ? "Toi" : frVu(m))}</span><span class="sm ${a === "yes" ? "cmok" : a === "maybe" ? "cmmay" : "mut"}">${a === "yes" ? "vient" : a === "maybe" ? "peut-être" : a === "no" ? "ne vient pas" : "pas encore répondu"}</span></div>`; }).join("")}</div>` : ""}
    <div class="row cmgsmall"><button class="ghost small" data-act="cmGMeetAll">${S.cmGMeetAll ? "Moins" : "Qui vient ?"}</button><button class="ghost small" data-act="cmGMeetNew">Changer</button></div>`;
}
// ----- défi du groupe -----
const cmGWeeks = D => Math.max(1, Math.round(D.days / 7));
const cmGDefiT = D => D.kind === "ensemble" ? `${D.target} séances ensemble` : D.kind === "chacun3" ? `Chacun ${D.target} fois par semaine` : D.kind === "repas5" ? `Noter ses repas ${D.target} jours` : "Le plus de séances";
const cmGGoal = D => D.kind === "chacun3" ? D.target * cmGWeeks(D) : D.kind === "plus" ? 0 : D.target;
function cmGState(D) {
  const t = todayKey(), end = addDays(D.starts, D.days), P = D.people.filter(p => p.ok), sum = P.reduce((a, p) => a + p.n, 0);
  const won = D.kind === "ensemble" ? sum >= D.target : D.kind === "plus" ? false : P.length > 0 && P.every(p => p.n >= cmGGoal(D));
  return { t, end, P, sum, won, soon: D.starts > t, over: t >= end, left: Math.round((new Date(end + "T00:00:00") - new Date(t + "T00:00:00")) / 864e5) };
}
function cmGDefiH(G) {
  const D = G.defi, me = frMeId(), my = D.people.find(p => p.user_id === me), st = cmGState(D), admin = G.role === "admin";
  const goal = cmGGoal(D), max = Math.max(goal || 1, ...st.P.map(p => p.n), 1);
  const bars = st.P.slice().sort((a, b) => b.n - a.n).map(p => { const k = Math.min(goal || max, 8), w = goal ? Math.min(p.n, goal) : p.n, on = Math.round(w / (goal || max) * k);
    return `<div class="cmgbar">${cmGAv(G, p.user_id, "sm")}<span class="sm cmgbn">${esc(cmGName(G, p.user_id))}</span><span class="cmgseg" role="img" aria-label="${p.n}${goal ? " sur " + goal : ""}">${[...Array(k)].map((_, i) => `<i class="${i < on ? (p.user_id === me ? "me" : "on") : ""}"></i>`).join("")}</span><b class="sm">${p.n}</b></div>`; }).join("");
  let top;
  if (st.soon) top = `<div class="xs">Ça commence dans</div><div class="cmgbign">${st.left - D.days} jour${st.left - D.days > 1 ? "s" : ""}</div><div class="xs">${esc(cmDayLbl(D.starts, true))}, pour ${CM_GDAYS.find(x => x[0] === D.days) ? CM_GDAYS.find(x => x[0] === D.days)[1] : D.days + " jours"}</div>`;
  else if (st.over && st.won) top = `<div class="cmgparty">🎉</div><div class="cmgbign">${D.kind === "ensemble" ? `${st.sum} sur ${D.target} !` : "Réussi !"}</div><div class="xs">${st.P.map(p => `${esc(cmGName(G, p.user_id))} ${p.n}`).join(", ")}</div>`;
  else if (st.over) top = D.kind === "plus" ? `<div class="cmgparty">🏁</div><div class="cmgbign">${esc(cmGName(G, (st.P.slice().sort((a, b) => b.n - a.n)[0] || {}).user_id))} en tête</div>`
    : `<div class="cmgbign">${D.kind === "ensemble" ? `${st.sum} sur ${D.target}, tout près` : "Presque !"}</div><div class="xs">Pas grave : on retente, un peu plus facile.</div>`;
  else top = `<div class="xs">${st.left === 1 ? "Dernier jour" : `Encore ${st.left} jours`}</div><div class="cmgbign">${D.kind === "ensemble" ? `${st.sum} <small>sur ${D.target}</small>` : esc(cmGDefiT(D))}</div>
    ${D.kind === "ensemble" ? `<div class="cmgprog"><i style="width:${Math.min(100, Math.round(st.sum / D.target * 100))}%"></i></div>` : ""}`;
  const easier = Math.max(1, D.kind === "ensemble" ? Math.round(D.target * .8) : D.target - 1);
  const again = st.over ? `<div class="row cmacts">${st.won || D.kind === "plus" ? `<button class="grow" data-act="cmGDefiAgain" data-n="${D.target}">On remet ça</button>`
    : `<button class="grow" data-act="cmGDefiAgain" data-n="${easier}">Essayer avec ${easier}</button>`}</div>` : "";
  const ask = !st.over && !(my && my.ok) ? `<div class="card cmgask"><p class="sm b" style="margin:0">${my ? "Tu n'es pas dans ce défi" : "Tu es partant ?"}</p><div class="row cmacts"><button class="grow" data-act="cmGDefiIn" data-ok="1">${my ? "Finalement, je suis partant" : "Partant"}</button>${my ? "" : `<button class="sec grow" data-act="cmGDefiIn" data-ok="">Pas cette fois</button>`}</div></div>` : "";
  return `<div class="card cmdark cmgdefi"><div class="row between"><span class="sm b">${esc(cmGDefiT(D))}</span><button class="ghost small cmgdm" data-act="cmGDefiMenu" aria-label="Le défi : ce qui compte, sortir, arrêter">⋯</button></div><div class="cmgtop">${top}</div></div>
    ${ask}${bars ? `<div class="card cmranks"><div class="xs mut" style="padding:8px 0 2px">${D.kind === "ensemble" ? "Chacun sa part" : D.kind === "plus" ? "Le classement" : `Chacun son but : ${goal}`}</div>${bars}</div>` : ""}${again}
    ${S.cmGDM ? `<div class="card cmranks cmgdmenu">
      <div class="cmrow"><span class="grow"><span class="sm b">Ce qui compte</span><span class="xs mut">Une séance d'au moins 10 minutes, tous les sports, une par jour au plus. Une séance notée après compte aussi ✎. Un jour de repos n'enlève rien.</span></span></div>
      ${my && my.ok && !st.over ? `<button class="cmrow cmgbtn" data-act="cmGDefiIn" data-ok=""><span class="grow"><span class="sm b">Sortir du défi</span><span class="xs mut">tu restes dans le groupe</span></span>›</button>` : ""}
      ${admin && !st.over ? `<button class="cmrow cmgbtn" data-act="cmGDefiStop"><span class="grow"><span class="sm b cmred">${S.cmGStopOk ? "Confirmer : arrêter pour tout le monde" : "Arrêter le défi"}</span><span class="xs mut">pour tout le monde, responsable seulement</span></span></button>` : ""}</div>` : ""}
    <p class="xs mut cmnever">Celui qui ne répond pas n'est pas compté.</p>`;
}
// ----- phrases toutes prêtes (Vuthy, 29/12 : A) -----
function cmGSaysH(G) {
  const L = G.says.slice(0, 4).map(s => `<div class="cmrow">${cmGAv(G, s.user_id, "sm")}<span class="grow"><span class="xs mut">${esc(cmGName(G, s.user_id))} · ${esc(frAgo(s.at))}</span><span class="sm b">${esc(CM_SAY[s.k])}</span></span></div>`).join("");
  return `${L ? `<div class="card cmranks">${L}</div>` : ""}<div class="cmgsay">${CM_SAY.slice(1).map((t, i) => `<button class="chip" data-act="cmGSay" data-v="${i + 1}">${esc(t)}</button>`).join("")}</div>`;
}
function cmGWeekH(G) {
  const L = cmGIn(G).slice().sort((a, b) => b.week - a.week);
  return `<h3 class="hsec cmsec">Cette semaine</h3><div class="card cmranks">${L.map(m => `<div class="cmrow">${cmAv(m)}<span class="grow sm">${esc(m.me ? "Toi" : frVu(m))}</span><span class="sm mut">${m.week ? frPl(m.week, "séance", "séances") : "pas encore"}</span></div>`).join("")}</div>`;
}
// ----- les trois points -----
function cmGMenuH(G) {
  const n = cmGIn(G).length, admin = G.role === "admin", row = (act, t, s, v) => `<button class="cmrow cmgbtn" data-act="${act}"${v ? ` data-v="${v}"` : ""}><span class="grow"><span class="sm b">${t}</span>${s ? `<span class="xs mut">${s}</span>` : ""}</span><span class="mut">›</span></button>`;
  return `<div class="card cmdark cmghero" style="--gc:${cmGCol(G.group)}"><div class="grow"><div class="b cmgmt">${esc(frMot(G.group.name))}</div><div class="xs">créé par ${esc(frMot(G.group.by) || "un ancien membre")}</div></div>${cmGStack(G, cmGIn(G).map(m => m.user_id))}</div>
    <div class="card cmranks">${row("cmGSub", "Membres", frPl(n, "personne", "personnes"), "members")}${row("cmGSub", "Notifications", cmGMuted(G.mute_until) ? "Coupées 🔕" : "Rendez-vous, défis, phrases", "notif")}${row("cmGSub", "Ce que le groupe voit de moi", "Mes séances, pas le détail", "voit")}${admin ? row("cmGInvite", "Inviter quelqu'un", "Lien, QR code ou code") : ""}</div>
    <div class="card cmranks">${admin ? row("cmGSub", "Nom et couleur", "", "edit") : ""}<button class="cmrow cmgbtn" data-act="cmGReport"><span class="grow sm b">${S.cmGRepOk ? "Confirmer le signalement" : "Signaler le groupe"}</span><span class="mut">›</span></button></div>
    <div class="card cmranks"><button class="cmrow cmgbtn" data-act="cmGLeave"><span class="grow sm b cmred">Quitter le groupe</span></button>${admin ? `<button class="cmrow cmgbtn" data-act="cmGDel"><span class="grow sm b cmred">Supprimer le groupe</span></button>` : ""}</div>`;
}
function cmGMembersH(G) {
  const admin = G.role === "admin", act = cmGIn(G), wait = admin ? G.members.filter(m => m.role === "invited") : [];
  return `${admin ? `<div class="row between"><span></span><button class="ghost small" data-act="cmGInvite">Inviter</button></div>` : ""}<div class="card cmranks">${act.map(m => `<button class="cmrow cmgbtn" data-act="cmGMember" data-v="${m.user_id}"${m.me ? " disabled" : ""}>${cmAv(m)}<span class="grow"><span class="sm b">${esc(m.me ? "Toi" : frVu(m))}</span>${m.role === "admin" ? `<span class="xs mut">responsable</span>` : ""}</span>${m.me ? "" : `<span class="mut">›</span>`}</button>`).join("")}</div>
    ${wait.length ? `<h3 class="hsec cmsec">En attente</h3><div class="card cmranks">${wait.map(m => `<div class="cmrow">${cmAv(m)}<span class="grow"><span class="sm b">${esc(frVu(m))}</span><span class="xs mut">invité</span></span><button class="sec small" data-act="cmGKick" data-v="${m.user_id}">Annuler</button></div>`).join("")}</div>` : ""}`;
}
function cmGNotifH(G) {
  const mu = cmGMuted(G.mute_until), b = (v, l) => `<button class="${S.cmGMute === v ? "on" : ""}" data-act="cmGMute" data-v="${v}">${l}</button>`;
  return `<div class="card"><p class="sm" style="margin:0 0 4px">Tu reçois une notification quand quelqu'un propose de se retrouver, lance un défi ou envoie une phrase. « Un tel a fini sa séance » : jamais par défaut.</p>
    ${mu ? `<p class="sm b">🔕 Coupées ${G.mute_until === "infinity" ? "pour toujours" : "jusqu'au " + new Date(G.mute_until).toLocaleString("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" })}</p><button class="sec" style="width:100%" data-act="cmGMute" data-v="on">Remettre les notifications</button>` : ""}</div>
    <h3 class="hsec cmsec">Couper tout le groupe</h3><div class="seg cmgseg3">${b("soir", "Ce soir")}${b("sem", "1 semaine")}${b("tjs", "Toujours")}</div>
    <p class="xs mut cmnever">Le groupe ne sait pas que tu as coupé.</p>`;
}
function cmGVoitH() {
  const ok = t => `<li class="sm"><span class="cmok">✓</span>${t}</li>`, no = t => `<li class="sm"><span class="cmno">✕</span>${t}</li>`;
  return `<div class="card"><p class="sm b" style="margin:0 0 6px">Le groupe voit</p><ul class="cmglist">${ok("Combien de séances tu fais par jour (pas le détail)")}${ok("Si tu viens au rendez-vous")}${ok("Les phrases que tu envoies")}${ok("Ton avancée dans un défi, si tu es partant")}</ul>
    <p class="sm b" style="margin:12px 0 6px">Jamais</p><ul class="cmglist">${no("Ton poids, tes mensurations, tes photos")}${no("Tes calories et ce que tu manges")}${no("Où tu es : le lieu est écrit à la main")}</ul></div>`;
}
function cmGEditH(G) {
  const F = S.cmGE || (S.cmGE = { name: G.group.name, color: G.group.color });
  return `<div class="card cmdark cmgnew" style="--gc:${CM_GC[F.color]}"><label class="xs" for="cmGEName">Nom du groupe</label><input id="cmGEName" maxlength="40" value="${esc(F.name)}" class="cmgname">
    <div class="cmgcols">${CM_GC.map((c, i) => `<button class="cmgcol${F.color === i ? " on" : ""}" style="--c:${c}" data-act="cmGECol" data-v="${i}" aria-label="Couleur ${i + 1}" aria-pressed="${F.color === i}"></button>`).join("")}</div></div>
    <button class="cmbig" data-act="cmGESave">Enregistrer</button>`;
}

// ----- feuilles : créer, inviter, se retrouver, lancer un défi, quitter, supprimer, un membre -----
function cmGNewSheet() {
  const F = S.cmGN || (S.cmGN = { name: "", color: 0, f: {} }), fr = frFriends(), n = Object.keys(F.f).filter(k => F.f[k]).length;
  return `<h2>Nouveau groupe</h2><div class="card cmdark cmgnew" style="--gc:${CM_GC[F.color]}"><label class="xs" for="cmGName">Nom du groupe</label><input id="cmGName" maxlength="40" placeholder="La salle du mardi" value="${esc(F.name)}" class="cmgname">
    <div class="cmgcols">${CM_GC.map((c, i) => `<button class="cmgcol${F.color === i ? " on" : ""}" style="--c:${c}" data-act="cmGNSet" data-k="color" data-v="${i}" aria-label="Couleur ${i + 1}" aria-pressed="${F.color === i}"></button>`).join("")}</div></div>
    ${fr.length ? `<div class="sm" style="margin:10px 0 6px">Avec qui ?</div><div class="cmgfr">${fr.map(p => `<button class="cmgf${F.f[p.user_id] ? " on" : ""}" data-act="cmGNSet" data-k="f" data-v="${p.user_id}" aria-pressed="${!!F.f[p.user_id]}">${cmAv(p)}<span class="xs">${esc(frVu(p))}</span></button>`).join("")}</div>`
      : `<p class="xs mut">Tu pourras inviter avec un lien ou un code une fois le groupe créé.</p>`}
    <button style="width:100%;margin-top:12px" data-act="cmGCreate">${n ? `Créer avec ${frPl(n, "ami", "amis")}` : "Créer le groupe"}</button>`;
}
const cmGLink = c => `${location.origin}${location.pathname}#groupe=${c}`;
function cmGInviteSheet() {
  const C = S.cmGC, G = FR.cm.g[S.cmG]; if (!G) return "";
  const out = frFriends().filter(p => !G.members.some(m => m.user_id === p.user_id));
  if (!C) return `<h2>Inviter</h2><p class="sm mut">${navigator.onLine ? "Préparation du lien…" : "Il faut internet pour inviter."}</p>`;
  return `<h2>Inviter</h2><div class="fr-qrbox">${frQR(cmGLink(C.code))}</div><p class="xs mut c">Il scanne, il est dedans.</p>
    <div class="c"><span class="cmcode cmgcode" aria-label="Code ${esc(C.code.split("").join(" "))}">${esc(C.code)}</span></div>
    <button style="width:100%;margin-top:10px" data-act="cmGSend">Envoyer un lien</button>
    <p class="xs mut c">Le lien marche 7 jours. <button class="ghost small cmglink" data-act="cmGNewCode">${S.cmGNewOk ? "Confirmer : l'ancien ne marchera plus" : "Le changer"}</button></p>
    ${out.length ? `<div class="sm" style="margin:10px 0 6px">Ou inviter un ami</div><div class="chips">${out.map(p => `<button class="chip" data-act="cmGInvF" data-v="${p.user_id}">${esc(frVu(p))}</button>`).join("")}</div>` : ""}`;
}
function cmGMeetSheet() {
  const F = S.cmGM, G = FR.cm.g[S.cmG]; if (!F || !G) return ""; const t = todayKey(), others = cmGIn(G).length - 1;
  const days = [...Array(7)].map((_, i) => addDays(t, i));
  return `<h2>Se retrouver</h2><div class="sm" style="margin:8px 0 6px">Quel jour ?</div><div class="cmgdays">${days.map(k => { const d = new Date(k + "T00:00:00");
    return `<button class="cmgday${F.day === k ? " on" : ""}" data-act="cmGMSet" data-k="day" data-v="${k}" aria-pressed="${F.day === k}"><span class="xs">${d.toLocaleDateString("fr-FR", { weekday: "short" })}</span><b>${d.getDate()}</b></button>`; }).join("")}</div>
    <label class="cmgfield"><span class="sm">À quelle heure ?</span><input id="cmGAt" type="time" value="${esc(F.at)}"></label>
    <label class="cmgfield"><span class="sm">Quelle séance ?</span><input id="cmGSes" maxlength="60" placeholder="Jambes" value="${esc(F.session)}"></label>
    <label class="cmgfield"><span class="sm">Où ?</span><input id="cmGPlace" maxlength="60" placeholder="Salle du centre" value="${esc(F.place)}"></label>
    <label class="cmgfield cmgsw"><span class="sm">Chaque semaine</span><input id="cmGWeekly" type="checkbox"${F.weekly ? " checked" : ""}></label>
    <button style="width:100%;margin-top:10px" data-act="cmGMeetSend">${others > 0 ? `Proposer aux ${others} autre${others > 1 ? "s" : ""}` : "Proposer"}</button>
    <p class="xs mut c">Le lieu est écrit à la main. Pas de position GPS.</p>`;
}
function cmGDefiSheet() {
  const F = S.cmGD, G = FR.cm.g[S.cmG]; if (!F || !G) return ""; const n = Math.max(2, cmGIn(G).length);
  if (!F.kind) {
    const card = (k, c, t, s) => `<button class="cmgact" style="--gc:${c}" data-act="cmGDSet" data-k="kind" data-v="${k}"><span class="grow"><b>${t}</b><span class="xs">${s}</span></span>›</button>`;
    return `<h2>Lancer un défi</h2>${cmSport() ? `<div class="xs mut cmgdk">On gagne ensemble</div>${card("ensemble", "#3c4f7a", `${n * 3} séances cette semaine`, `à vous ${n}, environ 3 chacun`)}${card("chacun3", "#3c4f7a", "Chacun 3 fois par semaine", "ça compte si tout le monde y arrive")}` : ""}
      ${cmFood() ? card("repas5", "#2a8a87", "Noter ses repas 5 jours", "sans montrer ce qu'on mange") : ""}
      ${cmSport() ? `<div class="xs mut cmgdk">Chacun pour soi</div>${card("plus", "#8a2d48", "Le plus de séances", "jusqu'à la fin du défi")}` : ""}
      <button class="sec" style="width:100%;margin-top:8px" data-act="cmGDSet" data-k="kind" data-v="${cmSport() ? "ensemble" : "repas5"}">Créer le mien</button>`;
  }
  const t = todayKey(), mon = addDays(cmMon(), 7), starts = [[t, "Aujourd'hui"], [addDays(t, 1), "Demain"], [mon, "Lundi"]].filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i);
  const tg = F.target, per = F.kind === "ensemble" ? `environ ${Math.max(1, Math.round(tg / n))} par personne` : F.kind === "chacun3" ? "fois par semaine, chacun" : F.kind === "repas5" ? "jours notés, chacun" : "";
  const seg = (k, L) => `<div class="seg">${L.map(([v, l]) => `<button class="${F[k] === v ? "on" : ""}" data-act="cmGDSet" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</div>`;
  return `<h2>${esc(cmGDefiT({ kind: F.kind, target: tg }))}</h2>
    ${F.kind === "plus" ? "" : `<div class="card cmgtg"><div class="xs mut">Le but</div><div class="row cmgtgr"><button class="ghost cmgpm" data-act="cmGDSet" data-k="target" data-v="${tg - 1}" aria-label="Moins">−</button><b>${tg}</b><button class="ghost cmgpm" data-act="cmGDSet" data-k="target" data-v="${tg + 1}" aria-label="Plus">＋</button></div><div class="xs mut">${per}</div></div>`}
    <div class="sm" style="margin:10px 0 6px">Combien de temps ?</div>${seg("days", CM_GDAYS)}
    ${cmSport() && (F.kind === "ensemble" || F.kind === "plus") ? `<div class="sm" style="margin:10px 0 6px">On gagne comment ?</div>${seg("kind", [["ensemble", "Ensemble"], ["plus", "Chacun pour soi"]])}` : ""}
    <div class="sm" style="margin:10px 0 6px">Il commence</div>${seg("starts", starts)}
    <button style="width:100%;margin-top:12px" data-act="cmGDefiSend">Proposer au groupe</button><p class="xs mut c">Chacun dit s'il est partant. Celui qui ne répond pas n'est pas compté.</p>`;
}
function cmGLeaveSheet() {
  const G = FR.cm.g[S.cmG]; if (!G) return ""; const me = frMeId(), others = cmGIn(G).filter(m => !m.me), lastAdmin = G.role === "admin" && !others.some(m => m.role === "admin");
  if (!others.length) return `<div class="c">${cmKet("cmgk")}</div><h2 class="c">Quitter ${esc(frMot(G.group.name))} ?</h2><p class="sm mut c">Tu es le dernier : le groupe disparaît. Tes séances restent chez toi.</p>
    <button class="danger" style="width:100%" data-act="cmGLeaveGo">Quitter</button><button class="sec" style="width:100%;margin-top:8px" data-act="closeSheet">Rester</button>`;
  if (lastAdmin && S.cmGNext !== undefined) return `<h2 class="c">Qui prend la suite ?</h2><p class="sm mut c">Tu es responsable. Choisis quelqu'un.</p><div class="card cmranks">${others.map(m => `<button class="cmrow cmgbtn" data-act="cmGNextSet" data-v="${m.user_id}" aria-pressed="${S.cmGNext === m.user_id}">${cmAv(m)}<span class="grow sm b">${esc(frVu(m))}</span><span class="cmradio${S.cmGNext === m.user_id ? " on" : ""}"></span></button>`).join("")}</div>
    <button style="width:100%" data-act="cmGLeaveGo"${S.cmGNext ? "" : " disabled"}>${S.cmGNext ? `${esc(frVu(others.find(m => m.user_id === S.cmGNext)))} prend la suite, je quitte` : "Choisis quelqu'un"}</button>`;
  const ad = cmGIn(G).filter(m => m.role === "admin" && !m.me).map(m => frVu(m));
  return `<div class="c">${cmKet("cmgk")}</div><h2 class="c">Quitter ${esc(frMot(G.group.name))} ?</h2><p class="sm mut c">Tes séances restent chez toi.<br>${ad.length ? `Seul${ad.length > 1 ? "s" : ""} ${esc(ad.join(", "))} le saur${ad.length > 1 ? "ont" : "a"}.` : "Personne n'est prévenu."}</p>
    <button class="danger" style="width:100%" data-act="${lastAdmin ? "cmGNextAsk" : "cmGLeaveGo"}">Quitter</button><button class="sec" style="width:100%;margin-top:8px" data-act="closeSheet">Rester</button>`;
}
function cmGDelSheet() {
  const G = FR.cm.g[S.cmG]; if (!G) return ""; const n = cmGIn(G).length;
  return `<div class="c">${cmKet("cmgk")}</div><h2 class="c">Supprimer le groupe ?</h2><p class="sm mut c">${n > 1 ? `Les ${n} perdent` : "Tu perds"} le groupe${G.defi ? " et le défi en cours" : ""}${G.meet ? ", le rendez-vous" : ""} et les phrases.<br>Personne ne perd ses séances.</p>
    <button class="danger" style="width:100%" data-act="cmGDelGo">Supprimer</button><button class="sec" style="width:100%;margin-top:8px" data-act="closeSheet">Garder le groupe</button>`;
}
function cmGMemberSheet() {
  const G = FR.cm.g[S.cmG], m = G && G.members.find(x => x.user_id === S.cmGU); if (!m) return ""; const admin = G.role === "admin", fr = FR.people[m.user_id] && FR.people[m.user_id].status === "friends";
  const row = (act, t, s, cls) => `<button class="cmrow cmgbtn" data-act="${act}" data-v="${m.user_id}"><span class="grow"><span class="sm b ${cls || ""}">${t}</span>${s ? `<span class="xs mut">${s}</span>` : ""}</span><span class="mut">›</span></button>`;
  return `<div class="c">${cmAv(m, "big")}<h2>${esc(frVu(m))}</h2></div><div class="cmranks">
    ${fr ? row("cmGUser", "Voir sa page") : ""}${admin && m.role !== "admin" ? row("cmGAdmin", S.cmGOk === "ad" ? "Confirmer" : "En faire un responsable", "il pourra inviter et retirer") : ""}
    ${admin ? row("cmGKick", S.cmGOk === "k" + m.user_id ? "Confirmer : retirer" : "Retirer du groupe", "il ne sera pas prévenu") : ""}
    ${row("cmGBlock", S.cmGOk === "bl" ? "Confirmer : signaler et bloquer" : "Signaler ou bloquer", "", "cmred")}</div>`;
}

// ----- l'écran : la page d'un groupe s'ouvre en grand (comme la page d'un ami) -----
(function () {
  const v0 = cmView;
  cmView = function () {
    if (S.cmG && S.tab === "amis" && frOn() && FR.me && !S.cmFeed && !S.cmU && !S.cmPost) return pfHeadHTML("amis") + cmGroupPageH(S.cmG);
    return v0.apply(this, arguments);
  };
})();
const cmGCur = () => FR.cm.g[S.cmG];
const cmGDo = async (el, fn, args, ok, after) => {
  if (!cmGNet()) return false; if (el) el.disabled = true;
  try { const r = await frCall(fn, args); if (ok) toast(ok); if (after) after(r); return r == null ? true : r; }
  catch (e) { toast(/choisis/.test(String(e && e.message)) ? "Choisis qui prend la suite" : /trop de groupes/.test(String(e && e.message)) ? "20 groupes au plus" : /déjà en cours/.test(String(e && e.message)) ? "Un défi est déjà en cours dans ce groupe" : /complet/.test(String(e && e.message)) ? "Ce groupe est complet (50 personnes)" : /code inconnu/.test(String(e && e.message)) ? "Ce code ne marche plus" : frErr(e)); if (el) el.disabled = false; return false; }
};
function cmMuteUntil(v) { const d = new Date(); if (v === "soir") { d.setDate(d.getDate() + (d.getHours() < 6 ? 0 : 1)); d.setHours(6, 0, 0, 0); return d.toISOString(); } if (v === "sem") return new Date(Date.now() + 7 * 864e5).toISOString(); return v === "tjs" ? "infinity" : null; }
Object.assign(ACT, {
  cmGroupGo: el => { ACT.cmGroupsGo(); S.cmG = el.dataset.v; render(); }, // depuis une notification : ce groupe-là
  cmGroupsGo: () => { S.tab = "amis"; S.cmT = "groupes"; S.cmG = null; S.cmGV = ""; S.cmU = null; S.cmFeed = false; S.cmPost = null; S.frV = ""; cmGAfter(); window.scrollTo(0, 0); },
  cmGOpen: el => { S.cmG = el.dataset.v; S.cmGV = ""; S.cmGDM = false; render(); window.scrollTo(0, 0); },
  cmGBack: () => { S.cmG = null; S.cmGV = ""; render(); window.scrollTo(0, 0); },
  cmGSub: el => { const v = (el && el.dataset.v) || ""; S.cmGV = v ? v : S.cmGV === "menu" || !S.cmGV ? "" : "menu"; S.cmGE = null; S.cmGRepOk = false; S.cmGMute = null; render(); window.scrollTo(0, 0); },
  cmGNew: () => { S.cmGN = { name: "", color: 0, f: {} }; openSheet(cmGNewSheet); },
  cmGNSet: el => { const F = S.cmGN, i = document.getElementById("cmGName"); if (i) F.name = i.value; if (el.dataset.k === "color") F.color = +el.dataset.v; else F.f[el.dataset.v] = !F.f[el.dataset.v]; renderSheet(); },
  cmGCreate: async el => {
    const F = S.cmGN, i = document.getElementById("cmGName"), name = ((i && i.value) || "").trim(); if (!name) { toast("Donne un nom au groupe"); if (i) i.focus(); return; }
    const id = await cmGDo(el, "fr_group_new", { p_name: name, p_color: F.color, p_friends: Object.keys(F.f).filter(k => F.f[k]) });
    if (id && typeof id === "string") { S.cmGN = null; closeSheet(); toast("Groupe créé ✓"); S.cmG = id; S.cmGV = ""; cmGAfter(id); window.scrollTo(0, 0); }
  },
  cmGAnswer: async el => { const id = el.dataset.v, ok = !!el.dataset.ok; if (await cmGDo(el, "fr_group_answer", { p_group: id, p_ok: ok }, ok ? "Bienvenue dans le groupe ✓" : "Invitation refusée")) { if (ok) S.cmG = id; else FR.cm.groups = (FR.cm.groups || []).filter(g => g.id !== id); cmGAfter(id); } },
  cmGCodeGo: () => { const i = document.getElementById("cmGCode"), c = ((i && i.value) || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase(); if (c.length < 6) { toast("Le code a 6 lettres"); return; } S.cmJoin = c; FR.cm.peek = null; render(); },
  cmGJoinX: () => { S.cmJoin = null; FR.cm.peek = null; render(); },
  cmGJoin: async el => { const id = await cmGDo(el, "fr_group_join", { p_code: S.cmJoin }); if (id && typeof id === "string") { S.cmJoin = null; FR.cm.peek = null; S.cmG = id; S.cmGV = ""; toast("Tu es dans le groupe ✓"); cmGAfter(id); } else if (id === true) { toast("Ce code ne marche plus"); if (el) el.disabled = false; } },
  cmGInvite: async () => { const G = cmGCur(); if (!G) return; S.cmGC = null; S.cmGNewOk = false; openSheet(cmGInviteSheet); if (!navigator.onLine) return;
    try { S.cmGC = await frCall("fr_group_code", { p_group: G.id, p_new: false }); } catch (e) { toast(frErr(e)); } renderSheet(); },
  cmGNewCode: async () => { if (!S.cmGNewOk) { S.cmGNewOk = true; renderSheet(); return; } S.cmGNewOk = false; const r = await cmGDo(null, "fr_group_code", { p_group: S.cmG, p_new: true }, "Nouveau lien ✓"); if (r && r.code) S.cmGC = r; renderSheet(); },
  cmGSend: async () => { const C = S.cmGC, G = cmGCur(); if (!C || !G) return; const txt = t("Rejoins « {0} » dans l'app (code {1}, 7 jours) : {2}", G.group.name, C.code, cmGLink(C.code));
    try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast("Lien copié ✓"); } } catch (e) { if (!e || e.name !== "AbortError") toast(`Code du groupe : ${C.code}`); } },
  cmGInvF: async el => { const u = el.dataset.v; if (await cmGDo(el, "fr_group_invite", { p_group: S.cmG, p_friends: [u] }, `Invitation envoyée à ${frVu(FR.people[u])} ✓`)) { FR.cm.t["g:" + S.cmG] = 0; cmGroupLoad(S.cmG); el.remove(); } },
  cmGMeetNew: () => { const G = cmGCur(), M = G && G.meet; const nx = typeof nextSessionName === "function" ? nextSessionName() : "";
    S.cmGM = M ? { day: M.day, at: M.at, session: M.session, place: M.place, weekly: M.weekly } : { day: addDays(todayKey(), 1), at: "19:00", session: nx || "", place: "", weekly: false }; openSheet(cmGMeetSheet); },
  cmGMSet: el => { const F = S.cmGM; ["At", "Ses", "Place"].forEach((k, i) => { const x = document.getElementById("cmG" + k); if (x) F[["at", "session", "place"][i]] = x.value; }); const w = document.getElementById("cmGWeekly"); if (w) F.weekly = w.checked; F[el.dataset.k] = el.dataset.v; renderSheet(); },
  cmGMeetSend: async el => { const F = S.cmGM, g = id => document.getElementById(id); const at = (g("cmGAt") || {}).value || F.at; if (!/^\d{2}:\d{2}$/.test(at)) { toast("Choisis une heure"); return; }
    if (await cmGDo(el, "fr_group_meet", { p_group: S.cmG, p_day: F.day, p_at: at, p_session: ((g("cmGSes") || {}).value || "").trim(), p_place: ((g("cmGPlace") || {}).value || "").trim(), p_weekly: !!(g("cmGWeekly") || {}).checked }, "Rendez-vous proposé ✓")) { S.cmGM = null; closeSheet(); cmGAfter(S.cmG); } },
  cmGRsvp: async el => { const G = cmGCur(); if (!G || !G.meet) return; const v = el.dataset.v, me = frMeId();
    if (await cmGDo(el, "fr_group_rsvp", { p_meet: G.meet.id, p_answer: v })) { G.meet.answers = G.meet.answers.filter(a => a.user_id !== me).concat([{ user_id: me, answer: v }]); toast(v === "yes" ? "À tout à l'heure 💪" : v === "maybe" ? "Noté : peut-être" : "Noté"); cmGAfter(S.cmG); } },
  cmGMeetAll: () => { S.cmGMeetAll = !S.cmGMeetAll; render(); },
  cmGSay: async el => { const k = +el.dataset.v; if (await cmGDo(el, "fr_group_say", { p_group: S.cmG, p_k: k }, `« ${CM_SAY[k]} » envoyé ✓`)) { const G = cmGCur(); if (G) G.says.unshift({ user_id: frMeId(), k, at: new Date().toISOString() }); el.disabled = false; cmGAfter(S.cmG); } },
  cmGDefiNew: () => { S.cmGD = { kind: "", target: 0, days: 7, starts: todayKey() }; openSheet(cmGDefiSheet); },
  cmGDSet: el => { const F = S.cmGD, k = el.dataset.k, v = el.dataset.v, G = cmGCur(), n = Math.max(2, G ? cmGIn(G).length : 2);
    if (k === "kind") { F.kind = v; F.target = v === "ensemble" ? n * 3 * Math.round(F.days / 7 || 1) : v === "chacun3" ? 3 : v === "repas5" ? 5 : 1; }
    else if (k === "days") { const d = +v, r = d / F.days; F.days = d; if (F.kind === "ensemble") F.target = Math.max(1, Math.round(F.target * r)); }
    else if (k === "target") F.target = Math.max(1, Math.min(F.kind === "chacun3" ? 7 : F.kind === "repas5" ? F.days : 200, +v));
    else F[k] = v; renderSheet(); },
  cmGDefiSend: async el => { const F = S.cmGD; if (!F || !F.kind) return;
    if (await cmGDo(el, "fr_group_defi_new", { p_group: S.cmG, p_kind: F.kind, p_target: F.target, p_days: F.days, p_starts: F.starts }, "Défi proposé ✓")) { S.cmGD = null; closeSheet(); cmGAfter(S.cmG); } },
  cmGDefiAgain: el => { const G = cmGCur(); if (!G || !G.defi) return; const D = G.defi, t = todayKey();
    S.cmGD = { kind: D.kind, target: +el.dataset.n || D.target, days: D.days, starts: t }; openSheet(cmGDefiSheet); },
  cmGDefiIn: async el => { const G = cmGCur(); if (!G || !G.defi) return; const ok = !!el.dataset.ok;
    if (await cmGDo(el, "fr_group_defi_in", { p_defi: G.defi.id, p_ok: ok }, ok ? "C'est parti ! 💪" : "Tu restes dans le groupe")) { const me = frMeId(); G.defi.people = G.defi.people.filter(p => p.user_id !== me).concat([{ user_id: me, ok, n: ok ? ((G.members.find(m => m.me) || {}).week || 0) : 0 }]); S.cmGDM = false; cmGAfter(S.cmG); } },
  cmGDefiMenu: () => { S.cmGDM = !S.cmGDM; S.cmGStopOk = false; render(); },
  cmGDefiStop: async el => { const G = cmGCur(); if (!G || !G.defi) return; if (!S.cmGStopOk) { S.cmGStopOk = true; render(); return; } S.cmGStopOk = false;
    if (await cmGDo(el, "fr_group_defi_stop", { p_defi: G.defi.id }, "Défi arrêté")) { G.defi = null; S.cmGDM = false; cmGAfter(S.cmG); } },
  cmGMute: async el => { const v = el.dataset.v; if (v !== "on" && S.cmGMute !== v) { S.cmGMute = v; render(); }
    const u = cmMuteUntil(v); if (await cmGDo(null, "fr_group_mute", { p_group: S.cmG, p_until: u }, u ? "Groupe coupé 🔕" : "Notifications remises ✓")) { const G = cmGCur(); if (G) G.mute_until = u; S.cmGMute = null; cmGAfter(S.cmG); } },
  cmGECol: el => { const i = document.getElementById("cmGEName"); if (i) S.cmGE.name = i.value; S.cmGE.color = +el.dataset.v; render(); },
  cmGESave: async el => { const i = document.getElementById("cmGEName"), name = ((i && i.value) || "").trim(); if (!name) { toast("Donne un nom au groupe"); return; }
    if (await cmGDo(el, "fr_group_edit", { p_group: S.cmG, p_name: name, p_color: S.cmGE.color }, "Enregistré ✓")) { const G = cmGCur(); if (G) Object.assign(G.group, { name, color: S.cmGE.color }); S.cmGE = null; S.cmGV = "menu"; cmGAfter(S.cmG); } },
  cmGReport: () => { const G = cmGCur(); if (!G) return; if (!S.cmGRepOk) { S.cmGRepOk = true; render(); return; } S.cmGRepOk = false;
    frQueue("fr_report", { p_user: null, p_share: null, p_comment: null, p_reason: `groupe ${G.id}` }, "rep:g" + G.id); toast("Merci, c'est signalé. On regarde."); render(); },
  cmGLeave: () => { S.cmGNext = undefined; openSheet(cmGLeaveSheet); },
  cmGNextAsk: () => { S.cmGNext = null; renderSheet(); },
  cmGNextSet: el => { S.cmGNext = el.dataset.v; renderSheet(); },
  cmGLeaveGo: async el => { const id = S.cmG; if (await cmGDo(el, "fr_group_leave", { p_group: id, p_next: S.cmGNext || null }, "Tu as quitté le groupe")) {
    closeSheet(); delete FR.cm.g[id]; FR.cm.groups = (FR.cm.groups || []).filter(g => g.id !== id); S.cmG = null; S.cmGV = ""; cmGAfter(); window.scrollTo(0, 0); } },
  cmGDel: () => openSheet(cmGDelSheet),
  cmGDelGo: async el => { const id = S.cmG; if (await cmGDo(el, "fr_group_delete", { p_group: id }, "Groupe supprimé")) {
    closeSheet(); delete FR.cm.g[id]; FR.cm.groups = (FR.cm.groups || []).filter(g => g.id !== id); S.cmG = null; S.cmGV = ""; cmGAfter(); window.scrollTo(0, 0); } },
  cmGMember: el => { S.cmGU = el.dataset.v; S.cmGOk = null; openSheet(cmGMemberSheet); },
  cmGUser: el => { closeSheet(); S.cmU = el.dataset.v; render(); window.scrollTo(0, 0); },
  cmGAdmin: async el => { if (S.cmGOk !== "ad") { S.cmGOk = "ad"; renderSheet(); return; } S.cmGOk = null;
    if (await cmGDo(el, "fr_group_admin", { p_group: S.cmG, p_user: el.dataset.v }, "C'est un responsable ✓")) { closeSheet(); cmGAfter(S.cmG); } },
  cmGKick: async el => { const u = el.dataset.v, G = cmGCur(), invited = G && (G.members.find(m => m.user_id === u) || {}).role === "invited";
    if (!invited && S.cmGOk !== "k" + u) { S.cmGOk = "k" + u; renderSheet(); return; } S.cmGOk = null;
    if (await cmGDo(el, "fr_group_kick", { p_group: S.cmG, p_user: u }, invited ? "Invitation annulée" : "Retiré du groupe")) { if (G) G.members = G.members.filter(m => m.user_id !== u); if (S.sheet) closeSheet(); cmGAfter(S.cmG); } },
  cmGBlock: el => { const u = el.dataset.v; if (S.cmGOk !== "bl") { S.cmGOk = "bl"; renderSheet(); return; } S.cmGOk = null;
    frQueue("fr_report", { p_user: u, p_share: null, p_comment: null, p_reason: "membre de groupe" }, "rep:" + u); frQueue("fr_block", { p_user: u }, "bl:" + u);
    FR.list = (FR.list || []).filter(x => x.user_id !== u); FR.feed = (FR.feed || []).filter(x => x.owner !== u); if (typeof frIndex === "function") frIndex(); frCacheSave();
    closeSheet(); toast("Signalé et bloqué. Tu ne verras plus ses phrases."); cmGAfter(S.cmG); }
});
if (!ACT.closeSheet) ACT.closeSheet = () => closeSheet();
// lien d'invitation d'un groupe (…/muscu/#groupe=CODE ou QR code) : la Communauté s'ouvre sur « Rejoindre »
(function cmGHash() {
  const m = (location.hash || "").match(/groupe=([A-Za-z0-9]{6})\b/); if (!m) return;
  S.cmJoin = m[1].toUpperCase(); history.replaceState(null, "", location.pathname + location.search);
  setTimeout(() => frGate(() => { if (frOn()) { S.tab = "amis"; S.cmT = "groupes"; S.cmG = null; render(); } else toast("Active Amis dans Profil pour rejoindre le groupe"); }), 500);
})();
// fin de séance : une ligne si la séance compte pour un défi de groupe
(function () {
  if (typeof viewFin !== "function") return; const v0 = viewFin;
  viewFin = function () {
    const h = v0.apply(this, arguments);
    try {
      if (!amisOn()) return h; // Amis fermé (ou refermé) : rien d'Amis sur la fin de séance
      const w = S.fin && Store.get(S.fin.id); if (!w || !w.end || w.end - w.start < CM_MIN) return h; const me = frMeId();
      const G = Object.values(FR.cm.g || {}).find(g => g.defi && g.defi.kind !== "repas5" && (g.defi.people.find(p => p.user_id === me) || {}).ok && !cmGState(g.defi).over && !cmGState(g.defi).soon);
      if (!G) return h; const D = G.defi, st = cmGState(D);
      const line = `<div class="card cmgfin"><div class="row between"><span class="sm b">Compte pour ${esc(frMot(G.group.name))}</span>${D.kind === "ensemble" ? `<span class="sm">${st.sum} sur ${D.target}</span>` : ""}</div>${D.kind === "ensemble" ? `<div class="cmgprog"><i style="width:${Math.min(100, Math.round(st.sum / D.target * 100))}%"></i></div>` : ""}</div>`;
      return h.replace(/(<\/div>\s*(?:<div class="fsundo|<div class="finbtns))/, line + "$1").replace(line + line, line);
    } catch (e) { return h; }
  };
})();
(function () {
  if (document.getElementById("cmcssE")) return; const st = document.createElement("style"); st.id = "cmcssE";
  st.textContent = `
.cmgsq{width:28px;height:28px;border-radius:8px;background:var(--gc);flex:none}.cmgh{display:inline-flex;align-items:center;gap:10px}.cmgh .cmgsq{width:22px;height:22px;border-radius:6px}
.cmgrow .grow,.cmgbtn .grow{display:flex;flex-direction:column;min-width:0}.cmgbtn{width:100%;background:none;border:0;color:var(--txt);text-align:left;cursor:pointer;border-radius:0}.cmgbtn[disabled]{opacity:1}
.cmgstack{display:inline-flex}.cmgstack .cmav{width:30px;height:30px;font-size:13px;margin-left:-8px;box-shadow:0 0 0 2px var(--card)}.cmgstack .cmav:first-child{margin-left:0}
.cmav.sm{width:32px;height:32px;font-size:14px}.cmav.big{width:84px;height:84px;font-size:34px;margin:6px auto}
.cmgact{display:flex;width:100%;align-items:center;gap:10px;text-align:left;background:var(--gc);color:#fff;border-radius:16px;padding:14px 16px;margin:8px 0;min-height:64px;font-size:20px}
.cmgact .grow{display:flex;flex-direction:column;gap:2px}.cmgact b{font-size:17px}.cmgact .xs{color:rgba(255,255,255,.85)}
.cmgmeet .cmgmt,.cmghero .cmgmt{font-size:20px;margin:2px 0}.cmgwho{gap:8px;align-items:center;margin:8px 0}.cmgwho .cmav{box-shadow:0 0 0 2px var(--u-hero,#1f2a44)}
.cmgrs{gap:6px}.cmgrsvp{flex:1;min-height:44px;border-radius:12px;background:rgba(255,255,255,.14);color:#fff}.cmgrsvp.on{background:#fff;color:#1f2a44;font-weight:700}
.cmgsmall{justify-content:flex-end;gap:4px;margin:-4px 0 8px}.cmgmore{gap:8px;margin:0 0 10px}.cmgmore:empty{display:none}
.cmgdefi .cmgtop{text-align:center;padding:6px 0 4px}.cmgbign{font-size:40px;font-weight:800;line-height:1.1;margin:2px 0}.cmgbign small{font-size:22px;font-weight:600;opacity:.8}.cmgparty{font-size:40px}
.cmgprog{height:10px;border-radius:5px;background:rgba(127,127,127,.25);overflow:hidden;margin:10px 0 2px}.cmgprog i{display:block;height:100%;background:#e3b04b;border-radius:5px}
.cmgdm{color:#fff;min-width:44px;min-height:36px}.cmgbar{display:flex;align-items:center;gap:8px;padding:7px 0}.cmgbn{width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmgseg{flex:1;display:flex;gap:4px}.cmgseg i{flex:1;height:12px;border-radius:6px;background:var(--chip)}.cmgseg i.on{background:var(--u-hero,#33415f)}.cmgseg i.me{background:#e3b04b}
html.dark .cmgseg i.on{background:#8ea2cf}
.cmgsay{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.cmgsay .chip{min-height:40px}
.cmghero{display:flex;align-items:center;gap:10px;background:var(--gc)!important}.cmghero .grow{min-width:0}.cmghero .cmav{box-shadow:0 0 0 2px var(--gc)}
.cmred{color:#c0263b}html.dark .cmred{color:#ff7a8a}.cmok{color:var(--grn,#2a8a5a);font-weight:700;margin-right:8px}.cmno{color:#c0263b;font-weight:700;margin-right:8px}.cmmay{color:#b9774a}
.cmglist{list-style:none;margin:0;padding:0}.cmglist li{display:flex;padding:5px 0}
.cmgjoin{text-align:center;margin:6px 0 10px}.cmgbig{display:inline-grid;place-items:center;width:84px;height:84px;border-radius:50%;background:var(--gc);color:#fff;font-size:34px;font-weight:700}
.cmgnew{background:var(--gc)!important;color:#fff;border:0;transition:background .2s}.cmgnew label{display:block;opacity:.85}.cmgname{width:100%;background:transparent;border:0;border-bottom:1.5px solid rgba(255,255,255,.5);color:#fff;font-size:22px;font-weight:700;padding:4px 0;border-radius:0}
.cmgname::placeholder{color:rgba(255,255,255,.6)}.cmgcols{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.cmgcol{width:40px;height:40px;min-height:40px;border-radius:50%;background:var(--c);border:2px solid rgba(255,255,255,.4);padding:0}.cmgcol.on{border:3px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.25)}
.cmgfr{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.cmgf{display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;color:var(--txt);padding:4px 0;position:relative;min-height:44px}
.cmgf .xs{max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cmgf.on::after{content:"✓";position:absolute;top:30px;left:calc(50% + 10px);width:20px;height:20px;border-radius:50%;background:#2a8a87;color:#fff;font:700 12px/20px system-ui;box-shadow:0 0 0 2px var(--card)}
.cmgcode{display:inline-block;margin-top:8px;letter-spacing:.22em;font-size:24px}.cmglink{padding:0 4px;min-height:32px;font-weight:700}
.cmgdays{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}.cmgday{flex:1 0 44px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:12px;background:var(--chip);color:var(--txt);min-height:56px}
.cmgday.on{background:var(--u-hero,#1f2a44);color:#fff}.cmgfield{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}
.cmgfield input{max-width:60%;text-align:right}.cmgsw input{width:24px;height:24px}.cmgdk{margin:10px 0 0}
.cmgtg{text-align:center}.cmgtgr{justify-content:center;align-items:center;gap:22px}.cmgtgr b{font-size:52px;min-width:90px}.cmgpm{width:44px;height:44px;border-radius:50%;font-size:22px;background:var(--chip)}
.cmgseg3{margin:0 0 4px}.cmgk{height:110px;width:auto}.cmradio{width:22px;height:22px;border-radius:50%;border:2px solid var(--line)}.cmradio.on{border:7px solid var(--u-hero,#1f2a44)}
.cmgfin{margin:10px 0}.cmgfin .cmgprog{background:rgba(127,127,127,.2)}
`; document.head.appendChild(st);
})();

// styles (seulement dans les essais : ce fichier n'est pas dans l'app publiée)
(function () {
  if (document.getElementById("cmcss")) return; const st = document.createElement("style"); st.id = "cmcss";
  st.textContent = `
.cmtabs{display:flex;gap:4px;margin:4px 0 0;padding:0 4px;position:relative;z-index:1}
.cmtab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 2px 7px;border-radius:14px 14px 0 0;background:transparent;color:var(--mut);font-size:12px;font-weight:600;min-height:56px;border:1px solid transparent;border-bottom:0}
.cmtab svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.cmtab.on{background:var(--card);color:var(--txt);border-color:var(--line);margin-bottom:-1px;padding-bottom:8px}
.cmpage{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:12px}
.cmtabs:has(.cmtab.on:first-child)+.cmpage{border-top-left-radius:0}.cmtabs:has(.cmtab.on:last-child)+.cmpage{border-top-right-radius:0}
.cmpage .card{box-shadow:none;background:var(--bg);border-color:var(--line)}
.cmpage .card.cmdark{background:var(--u-hero,#1f2a44);color:#fff;border:0}
.cmdark .mut,.cmdark .xs{color:rgba(255,255,255,.82)}
.cmhello{text-align:center;padding:18px 14px}.cmhello .pfk{display:block;margin:0 auto 8px;height:150px;width:auto}.cmbig2{width:100%;min-height:46px;margin-top:8px}
.cmht{font-size:18px;margin:4px 0}.cmbig{width:100%;min-height:48px;font-size:16px;margin-top:10px}
.cmnever{margin:8px 4px 0;text-align:center}.cmsec{margin:4px 4px 6px}
.cmcl{margin:10px 0 4px}.cmenter .cmcode{background:var(--chip);color:var(--txt);font:700 26px/1.1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.22em;padding:10px 14px;border-radius:12px;user-select:all;-webkit-user-select:all}
.cmacts{gap:8px;margin-top:10px}.cmenter{margin-top:12px;text-align:left}.cmenter summary{cursor:pointer;color:var(--acc);min-height:40px;display:flex;align-items:center;justify-content:center;font-weight:600}.cmnew{margin-top:6px}
.cmaddbtn{width:100%;margin:0 0 4px}.cmall{display:block;margin:0 auto 8px;min-height:44px}
.cmlist{padding:4px 10px}.cmfr{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 8px;padding:10px 0;border-bottom:1px solid var(--line)}.cmfr:last-child{border-bottom:0}
.cmfrh{display:flex;gap:10px;align-items:center;background:none;color:var(--txt);padding:0;text-align:left;min-height:44px}.cmfrh .grow{display:flex;flex-direction:column;min-width:0}
.cmav{width:42px;height:42px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:700;font-size:17px;color:#fff;background:var(--avc,#4a5f8a);box-shadow:0 0 0 2px var(--card),0 0 0 4px color-mix(in srgb,var(--avc,#4a5f8a) 45%,#9aa3b2)}
.cmavme{background:#f3dde6;overflow:hidden;--avc:#c9a24a}.cmavme .pfk{width:80%;height:auto;margin-top:12%}
.cmpod .cmav{width:54px;height:54px;font-size:21px;box-shadow:0 0 0 3px rgba(255,255,255,.25)}.cmpod .p1 .cmav{width:66px;height:66px;font-size:26px}
.cmclap{font-size:22px;min-width:44px;min-height:44px;border-radius:999px}.cmclap.on{background:var(--acc2)}
.cmtiles{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.cmtile{position:relative;aspect-ratio:3/4;padding:0;border:0;min-height:0;cursor:pointer;border-radius:12px;background:var(--chip);display:flex;align-items:center;justify-content:center;overflow:hidden}
.cmtile svg{width:92%;height:92%}.cmtile img{width:100%;height:100%;object-fit:cover}
.cmtw{background:#1f2a44}.cmtw .sil{stroke:#8d9bb8;fill:none}.cmtw svg.musc{width:100%;height:94%}.cmtw .m{fill:#c9d3e6;opacity:.32}.cmtw .m.sec{fill:#f59e0b;opacity:.8}.cmtw .m.prim{fill:#ef5a5f;opacity:.95}.cmtw i{color:#fff}.cmtm i{color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.cmtile .cmti,.cmtile svg.cmti{width:42%;height:42%;fill:none;stroke:var(--mut);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:flex}
.cmtile .cmti svg{width:100%;height:100%}
.cmtile i{position:absolute;bottom:5px;left:7px;font:700 12px/1 inherit;font-style:normal;color:var(--mut)}
.cmt0{background:transparent;border:1.5px dashed var(--line)}
.cmpod .cmpk{text-align:center;margin-bottom:8px}.cmpodr{display:flex;align-items:flex-end;justify-content:center;gap:8px}
.cmpc{flex:1;max-width:120px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}.cmpn{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmstep{width:100%;border-radius:12px 12px 4px 4px;background:rgba(255,255,255,.13);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px 2px}
.cmstep b{font-size:24px}.p1 .cmstep{height:100px;background:#e3b04b;color:#3a2a08}.p1 .cmstep span{color:#3a2a08}.p2 .cmstep{height:74px}.p3 .cmstep{height:58px}
.cmpc.me .cmpn{color:#f3c867}
.cmranks{padding:4px 10px}.cmrow{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);min-height:48px}.cmrow:last-child{border-bottom:0}
.cmrow.me{box-shadow:inset 4px 0 0 #e3b04b;margin:0 -10px;padding:9px 10px 9px 14px;border-radius:10px;background:color-mix(in srgb,#e3b04b 12%,transparent)}.cmrow.me .grow{font-weight:700}.cmpl{width:22px;text-align:center}
.cmstick{position:sticky;bottom:76px}.cmdrow .grow{display:flex;flex-direction:column;min-width:0}
.cmpage .card.cmdefi{padding:0;overflow:hidden;text-align:left;background:var(--card)}
.cmkets{display:flex;justify-content:center;gap:6px;padding:18px 10px 10px;background:#bfe3e2}.cmkets .pfk{height:150px;width:auto}
html.dark .cmkets{background:#1f4a4a}.cmkets .cmk2{filter:hue-rotate(150deg) saturate(1.1)}.cmdb{padding:12px 14px 14px}.cmdt{font-size:20px}
.cmbar{display:flex;flex-wrap:wrap;gap:5px;margin:12px 0 6px}.cmbar i{flex:1 0 18px;max-width:30px;height:20px;border-radius:6px}.cmbar.fine i{flex-basis:10px;height:14px}
.cmbar .a{background:#7a2840}.cmbar .b{background:#2a8a87}.cmbar .z{background:var(--chip)}
.cmbarl{gap:8px}.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:0}.dot.a{background:#7a2840}.dot.b{background:#2a8a87}
html.dark .cmbar .a,html.dark .dot.a{background:#c25a80}html.dark .cmbar .b,html.dark .dot.b{background:#3fb3ae}
.cmvs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;gap:6px}.cmvsc .rgb,.cmvsc .pfk{width:96px;height:96px;margin:0 auto 4px;display:block;object-fit:contain}
.cmvsx{font-weight:800;opacity:.8}.cmvsn{grid-column:1/-1;margin:2px 0 0}
.cmcmpc{padding:6px 12px}.cmcmp{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:6px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}.cmcmp:last-of-type{border-bottom:0}
.cmcmp b{text-align:center}.cmcmp b.up{color:var(--grn)}.cmcmph b{font-size:13px;color:var(--mut)}
.cmclapbig{background:var(--chip);padding:0 16px}`;
  document.head.appendChild(st);
})();

// ---------- la cloche de l'Accueil (cahier du 29/12, § 5) : une ligne par demande d'ami reçue, seulement quand Amis est ouvert ----------
// Toucher la ligne ouvre l'onglet Communauté, où sont les demandes (Accepter / Refuser). Une demande traitée disparaît toute seule.
function homeBellMore() {
  if (typeof amisOn !== "function" || !amisOn()) return [];
  return frRequests().slice(0, 10).map(p => ({ id: `freq:${p.user_id}`, ic: "👋", t: frVu(p), s: t("veut t'ajouter en ami"), act: 'data-act="tab" data-v="amis"' }));
}
// une feuille qui s'ouvre fait partir le message noir du bas : il cachait ses boutons (planche du lot E, Coordination)
// seulement quand Amis est ouvert, et jamais un message qui a un bouton (« Annuler »…)
(function () { const o = openSheet; openSheet = function () { if (typeof amisOn === "function" && amisOn()) document.querySelectorAll(".toast").forEach(x => { if (!x.querySelector("button")) x.remove(); }); return o.apply(this, arguments); }; })();

// ---------- idées 22 à 25 (3e tour, validées le 31/12) ----------
// 22. Ma séance, en un lien : tout est dans le lien, après « # » (jamais envoyé au serveur ni gardé ailleurs). Mon ami l'ouvre,
// voit la séance et la copie, même sans compte. Charges cachées de base (case « Montrer mes charges » non cochée ; jamais si le réglage
// « Montrer mes charges » est coupé) : sans charges, la meilleure série ne garde que les répétitions (ou le temps, la distance). Avec mon code pour m'ajouter.
const CM_LNK_MAX = 6000;
function cmB64e(o) { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ""; b.forEach(x => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function cmB64d(t) { try { const s = atob(String(t).replace(/-/g, "+").replace(/_/g, "/")); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)))); } catch (e) { return null; } }
function cmLastW() { return workouts().find(w => !w.live && w.end && frBuild("workout", w._id)) || null; }
// « Jambes (Lucas) » : nom donné à une séance copiée d'un ami ; le lien ne dit pas le prénom de cet autre ami
function cmLnkName(n) {
  n = String(n || "Séance"); const m = n.match(/^(.+?) \((.+?)(?: \d+)?\)$/); if (!m) return n;
  const amis = new Set(Object.values(FR.people || {}).map(p => frName(p)).concat(Object.values(cmCopiedAll()).map(c => c && c.from)).filter(Boolean));
  return amis.has(m[2]) || m[2] === "un ami" ? m[1] : n;
}
// le lien de ma séance : { link, cut } (cut = exercices de la fin qui ne tiennent pas dans le lien)
function cmLnkOf(w, kg) {
  const b = w && frBuild("workout", w._id); if (!b) return { link: "", cut: 0 };
  const P = b.payload, show = !!kg && frLoads() && P.loads !== false, n0 = (P.ex || []).length;
  const best = x => { const o = Object.assign({}, x || {}); if (!show) delete o.w; return o; };
  const o = { v: 1, w: { name: cmLnkName(P.name), dur: P.dur, loads: show, ex: (P.ex || []).map(e => ({ id: e.id, name: e.name, eq: e.eq, mt: e.mt, n: e.n, best: best(e.best) })) } };
  const code = FR.me && FR.me.code; if (code) o.c = code;
  const base = `${location.origin}${location.pathname}#seance=`;
  let t = cmB64e(o); while (t.length > CM_LNK_MAX && o.w.ex.length > 1) { o.w.ex.pop(); t = cmB64e(o); }
  return t.length > CM_LNK_MAX ? { link: "", cut: n0 } : { link: base + t, cut: n0 - o.w.ex.length, name: o.w.name };
}
function cmLnkGet() {
  const m = (location.hash || "").match(/seance=([A-Za-z0-9_-]{10,8000})/); if (!m) return null;
  const o = cmB64d(m[1]); if (!o || typeof o !== "object") return null;
  const P = frPay("workout", o.w); if (!P || !(P.ex || []).length) return null;
  return { P, code: /^[A-Z0-9]{4,16}$/.test(String(o.c || "")) ? o.c : "" }; // même règle que les codes reçus du serveur (friendsclean)
}
// texte d'une série, comme dans le reste de l'app (kg ou livres selon mes réglages, « moins d'aide » pour un exercice assisté) ; sans charges : les répétitions
const cmSetTxt = (b, loads, mt) => { b = Object.assign({}, b || {}); if (loads === false || !(+b.w)) delete b.w; if (!("w" in b) && !+b.r && !+b.sec && !+b.km) return ""; return frRecVal(Object.assign(b, { mt: mt || "wr" })); };
// nom de l'exercice dans ma langue si je l'ai dans l'app, sinon le nom envoyé
const cmExN = e => (typeof EX !== "undefined" && EX[e.id] && EX[e.id].name) || e.name || "";
function cmLnkSheet() {
  const L = S.cmLnk; if (!L) return "";
  const P = L.P, on = typeof amisOn === "function" && amisOn();
  return `<h2 style="margin:0 0 4px">${esc(frMot(P.name) || "Séance")}</h2><p class="xs mut" style="margin:0 0 10px">Une séance envoyée par un ami${P.dur ? ` · ${P.dur} min` : ""}</p>
    <div class="card cmings">${P.ex.map(e => `<div class="cmingr"><span class="grow">${esc(frEx(cmExN(e), e.id))}</span><span class="xs mut">${e.n ? `${e.n} série${e.n > 1 ? "s" : ""}` : ""}</span><b>${esc(cmSetTxt(e.best, P.loads, e.mt))}</b></div>`).join("")}</div>
    ${L.done ? `<button class="cmcp on cmcpbig" disabled>✓ Copiée dans tes séances</button>` : `<button class="cmbig" data-act="cmLnkCopy">Copier dans mes séances</button>`}
    ${L.code ? `<button class="sec cmbig2" data-act="cmLnkAdd">${on ? "Ajouter cet ami" : "Ajouter cet ami (Amis à activer)"}</button>` : ""}
    <p class="xs mut cmnever">Tu la retrouves ensuite dans tes séances, avec tes charges à toi.</p>`;
}
function cmLnkHash() {
  const L = cmLnkGet(); if (!L && !/seance=/.test(location.hash || "")) return;
  history.replaceState(null, "", location.pathname + location.search);
  setTimeout(() => frGate(() => { if (!L) { toast("Ce lien de séance est abîmé"); return; } S.cmLnk = L; openSheet(cmLnkSheet); }), 600);
}
cmLnkHash(); window.addEventListener("hashchange", cmLnkHash); // l'app déjà ouverte reçoit aussi le lien
// avant d'envoyer : quelle séance part (nom, date), avec ou sans mes charges (sans, de base), et une confirmation pour une séance « Moi seul »
function cmLnkSendSheet() {
  const w = cmLastW(); if (!w) return `<p class="sm mut">Termine d'abord une séance pour l'envoyer.</p>`;
  const L = cmLnkOf(w, S.cmLnkKg), P = frBuild("workout", w._id).payload, solo = frRecVis(w._id) === "me", nb = (P.ex || []).length;
  return `<h2 style="margin:0 0 10px">Envoyer ma séance</h2>
    <div class="card cmlnkw"><b>${esc(frMot(L.name || cmLnkName(P.name)))}</b><span class="xs mut">${esc(fmtDay(dateKey(new Date(w.end || w.start))))} · ${nb} exercice${nb > 1 ? "s" : ""}${P.dur ? ` · ${P.dur} min` : ""}</span></div>
    ${frLoads() ? frSw("cmLnkKg", !!S.cmLnkKg, "Montrer mes charges", "Sinon, ton ami voit seulement tes répétitions.") : `<p class="xs mut cmlnkn">Tes charges ne partent pas : « Montrer mes charges » est coupé dans tes réglages d'Amis.</p>`}
    ${L.cut ? `<p class="xs cmlnkn cmwarn">Séance trop longue pour un lien : ${L.cut === nb ? "elle ne peut pas partir" : `les ${L.cut} derniers exercices ne partent pas`}.</p>` : ""}
    ${solo ? `<p class="xs cmlnkn cmwarn">Cette séance est en « Moi seul ». Celui qui reçoit le lien la verra.</p>` : ""}
    ${L.link ? `<button class="cmbig" data-act="cmLnkGo">${solo ? "Envoyer quand même" : "Envoyer"}</button>` : ""}`;
}
Object.assign(ACT, {
  cmLnkSend: () => { if (!cmLastW()) { toast("Termine d'abord une séance pour l'envoyer"); return; } S.cmLnkKg = false; openSheet(cmLnkSendSheet); },
  cmLnkKg: el => { S.cmLnkKg = !!el.checked; renderSheet(); },
  cmLnkGo: async () => {
    const w = cmLastW(), L = cmLnkOf(w, S.cmLnkKg), link = L.link; if (!link) { toast("Termine d'abord une séance pour l'envoyer"); return; } closeSheet();
    S.cmLnkLast = link; // pour les tests
    const txt = t("Ma séance « {0} » dans l'app Muscu : {1}", L.name, link);
    try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast("Lien copié ✓"); } } catch (e) { if (!e || e.name !== "AbortError") toast("Impossible d'envoyer le lien"); }
  },
  cmLnkCopy: () => { const L = S.cmLnk; if (!L || L.done) return; toast(frApply({ kind: "workout", payload: L.P, owner: null })); L.done = frApply.ok; renderSheet(); render(); },
  cmLnkAdd: () => { const L = S.cmLnk; if (!L || !L.code) return; S.frPrefill = L.code; S.cmLnk = null; closeSheet();
    if (typeof frOn === "function" && frOn()) { S.tab = "friends"; S.frV = "add"; render(); } else toast("Active Amis dans Profil pour ajouter ton ami"); }
});
// les deux boutons de la maquette 22 : « Envoyer ma séance » (s'il y en a une) et « Envoyer juste mon code »
(function () {
  const lnkH = () => cmLastW() ? `<p class="b cmht">Ta séance, en un lien</p><p class="xs mut">Ton ami l'ouvre, il voit ta séance et peut la copier. Même s'il n'a pas encore l'appli.</p>
    <button class="cmbig" data-act="cmLnkSend">Envoyer ma séance</button><button class="sec cmbig2" data-act="frInvite">Envoyer juste mon code</button>` : "";
  const h0 = cmHelloH; cmHelloH = function (off) { const l = !off && lnkH(); if (!l) return h0.apply(this, arguments);
    return `<div class="card cmhello">${cmKet("big")}${l}<button class="ghost small" data-act="frQRShow">Mon QR code</button>${cmCodeH()}</div>`; };
  const i0 = cmInviteH; cmInviteH = function () { const l = lnkH(); if (!l) return i0.apply(this, arguments);
    return `<div class="card cminv">${l}<button class="ghost small" data-act="frQRShow">Mon QR code</button>${cmCodeH()}</div>`; };
})();

// 23. « Cuisiné par tes amis » : une rangée dans Explorer, sous les recettes (les recettes que mes amis ont partagées)
// jamais en mode « muscu seule » ; jamais une recette que mes allergies ou ce que je ne mange pas interdisent ; « à vérifier » si on ne sait pas
const cmJuge = s => s.cut ? "verifier" : typeof pnJuge === "function" ? pnJuge(s.payload || {}).etat : "sur";
function cmFrRecipes() {
  if (typeof amisOn !== "function" || !amisOn() || !FR.me || !cmFood()) return [];
  const me = frMeId(), seen = new Set();
  return (FR.feed || []).filter(s => s.kind === "recipe" && s.owner !== me && !s.mine && !s.del && !seen.has(s.id) && seen.add(s.id) && cmJuge(s) !== "interdit")
    .sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0)).slice(0, 12);
}
if (typeof exploreBodyHTML === "function") {
  const x0 = exploreBodyHTML;
  exploreBodyHTML = function () {
    const h = x0.apply(this, arguments), L = S.xq ? [] : cmFrRecipes(); if (!L.length) return h;
    const row = `<div class="xrow cmxfr"><div class="xhd"><h3 class="hsec">Cuisiné par tes amis</h3></div><div class="xscroll">${L.map(s => {
      const p = FR.people[s.owner] || s;
      return `<button class="cmxcard" data-act="cmPostFrom" data-v="${esc(s.id)}"><span class="cmxph">${cmMediaH(s, false)}</span><b>${esc(frTitre(s) || frMot((s.payload || {}).name) || "Recette")}</b>${cmJuge(s) === "verifier" ? `<span class="xs cmxwarn">Allergènes à vérifier</span>` : ""}<span class="cmxwho">${cmAv(p, "cmavs")}<span class="xs">${esc(frVu(p))}</span></span></button>`; }).join("")}</div></div>`;
    const i = h.indexOf('<h3 class="hsec">Programmes</h3>'), j = i < 0 ? -1 : h.lastIndexOf('<div class="xrow">', i);
    return j < 0 ? h + row : h.slice(0, j) + row + h.slice(j);
  };
}
ACT.cmPostFrom = el => { S.tab = "amis"; S.cmT = ""; S.cmU = null; S.cmFeed = false; S.frV = ""; ACT.cmPost(el); }; // cmPost charge une recette gardée sans son contenu

// 24. La même séance, côte à côte : j'ai copié la séance d'un ami et je l'ai faite → mes charges et les siennes, exercice par exercice
function cmMyDone(c) { return c && c.kind === "workout" && c.name ? workouts().find(w => !w.live && w.end && w.name === c.name && w.start >= c.t) || null : null; }
function cmSideSheet() {
  const s = frFind(S.cmSide), c = s && cmCopied(s.id), w = cmMyDone(c); if (!s || !w) return `<p class="sm mut">Séance introuvable.</p>`;
  const P = s.payload || {}, p = FR.people[s.owner] || s;
  const myBest = id => { const e = (w.ex || []).find(x => x.id === id); if (!e) return null; const ss = workSets(e); return ss.length ? frSetOut(frBestSet(ss, mtOf(id)) || {}, true) : null; }; // mes charges : je les vois toujours
  const myDur = Math.round((typeof sxDurMs === "function" ? sxDurMs(w, w.end) : w.end - w.start) / 60000);
  const fmt = m => m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
  const bravo = s.my_reaction === "👏";
  return `<h2 style="margin:0 0 10px">La même séance</h2>
    <div class="card cmside"><div class="cmsidep">${cmAv({ me: true }, "cmavb")}<b>Toi</b><span class="xs">${fmt(myDur)}</span></div><div class="cmsidep">${cmAv(p, "cmavb")}<b>${esc(frVu(p))}</b><span class="xs">${P.dur ? fmt(P.dur) : ""}</span></div></div>
    <div class="card cmings">${(P.ex || []).map(e => { const m = myBest(e.id); return `<div class="cmsider"><b>${esc(m ? cmSetTxt(m, true, mtOf(e.id)) || "—" : "—")}</b><span class="xs mut grow">${esc(frEx(cmExN(e), e.id))}</span><b>${esc(cmSetTxt(e.best, P.loads, e.mt) || "—")}</b></div>`; }).join("")}</div>
    ${bravo ? `<button class="cmcp on cmcpbig" disabled>👏 Bravo envoyé</button>` : `<button class="cmbig" data-act="frReact" data-v="${esc(s.id)}" data-e="👏">Dire bravo à ${esc(frVu(p))}</button>`}`;
}
ACT.cmSide = el => { S.cmSide = el.dataset.v; openSheet(cmSideSheet); };
(function () {
  const p0 = cmPostPageH; cmPostPageH = function (id) {
    const h = p0.apply(this, arguments), s = h && frFind(id); if (!s || s.kind !== "workout" || !cmMyDone(cmCopied(s.id))) return h;
    const i = h.indexOf('<div class="cmpbtm">'); const b = `<button class="sec cmsidebtn" data-act="cmSide" data-v="${esc(s.id)}">La même séance, côte à côte</button>`;
    return i < 0 ? h + b : h.slice(0, i) + b + h.slice(i);
  };
})();

// 25. Savoir qu'on t'a copié : l'auteur est prévenu quand je fais sa séance ou cuisine sa recette, pas au moment de la copie
// (une seule fois par publication et par sorte ; le serveur vérifie que je vois la publication)
(function () {
  const c0 = ACT.frCopy;
  ACT.frCopy = function (el) {
    const s = frFind(el.dataset.v), was = s && cmCopied(s.id), rb = s && s.kind === "recipe" ? new Set(((Store.get("recipes", { items: [] }) || {}).items || []).map(r => r.id)) : null;
    const r = c0.apply(this, arguments), c = s && !was && cmCopied(s.id);
    if (c && !s.mine && (s.kind === "workout" || s.kind === "recipe") && frDefVis() !== "me") toast(`Copiée ✓ ${frVu(FR.people[s.owner] || s)} le saura quand tu l'auras ${s.kind === "workout" ? "faite" : "cuisinée"}`);
    if (c && !s.mine && rb) { const n = ((Store.get("recipes", { items: [] }) || {}).items || []).find(x => !rb.has(x.id)); if (n) { const all = cmCopiedAll(); all[s.id].rid = n.id; cmMineSet(CM_CP, all); } } // pour savoir quand je la cuisine
    return r;
  };
})();
function cmCopyCheck() {
  if (typeof amisOn !== "function" || !amisOn()) return;
  const all = cmCopiedAll(); let ch = false;
  Object.entries(all).forEach(([id, c]) => {
    if (!c || Date.now() - c.t > 30 * 864e5) return;
    const mw = c.kind === "workout" && !c.did && cmMyDone(c);
    if (mw) { c.did = 1; ch = true; if (frDefVis() !== "me" && frRecVis(mw._id) !== "me") frQueue("fr_copied", { p_share: id, p_what: "did" }, "cp:did:" + id, false); } // « Moi seul » : l'auteur n'est pas prévenu
    if (c.kind === "recipe" && c.rid && !c.cook) {
      let k = todayKey(), hit = false; for (let i = 0; i < 31 && !hit; i++, k = addDays(k, -1)) { if (Date.parse(k) < c.t - 864e5) break; hit = (day(k).entries || []).some(e => e.recipeId === c.rid); }
      if (hit) { c.cook = 1; ch = true; if (frDefVis() !== "me") frQueue("fr_copied", { p_share: id, p_what: "cooked" }, "cp:cook:" + id, false); }
    }
  });
  if (ch) cmMineSet(CM_CP, all);
}
if (typeof frRefresh === "function") { const f0 = frRefresh; frRefresh = function () { try { cmCopyCheck(); } catch (e) {} return f0.apply(this, arguments); }; }
(function () {
  if (document.getElementById("cmcssI")) return; const st = document.createElement("style"); st.id = "cmcssI";
  st.textContent = `
.cmxcard{flex:0 0 72%;max-width:260px;scroll-snap-align:start;display:flex;flex-direction:column;gap:6px;padding:0 0 10px;border-radius:16px;overflow:hidden;background:var(--card);color:var(--txt);text-align:left;border:1px solid var(--line)}
.cmxph{display:block;position:relative;aspect-ratio:16/10;background:var(--u-hero,#1f2a44);overflow:hidden}.cmxwarn{padding:0 12px;color:var(--warn,#b45309);font-weight:600}
.cmlnkw{display:flex;flex-direction:column;gap:2px;padding:12px 14px}.cmlnkn{margin:8px 2px}.cmwarn{color:var(--warn,#b45309);font-weight:600}.cmxph img{width:100%;height:100%;object-fit:cover;display:block}.cmxph .cmpic,.cmxph .cmpmus{display:grid;place-items:center;height:100%;font-size:34px;color:#fff}
.cmxcard>b{padding:0 12px;font-size:16px;line-height:1.25}.cmxwho{display:flex;align-items:center;gap:8px;padding:0 12px}.cmavs{width:30px;height:30px;font-size:13px}
.cmside{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:var(--u-hero,#1f2a44)!important;color:#fff;padding:16px 8px}.cmsidep{display:flex;flex-direction:column;align-items:center;gap:4px}.cmsidep .xs{opacity:.8}.cmavb{width:64px;height:64px;font-size:26px}
.cmsider{display:flex;align-items:center;gap:8px;padding:12px 0;border-bottom:1px solid var(--line)}.cmsider:last-child{border-bottom:0}.cmsider .grow{text-align:center}
.cmsidebtn{width:100%;margin:10px 0 0}`;
  document.head.appendChild(st);
})();

// ---------- l'âge pour Amis (questions O6 réglées le 31/12) ----------
// Dès 16 ans, ou l'âge du pays s'il est plus haut (le serveur décide, dans chaque porte d'Amis). La date de naissance est demandée à
// l'activation, l'âge calculé est montré avec « Corriger » ; elle part au serveur pour le calcul et n'est gardée nulle part (ni ici, ni là-bas).
// L'app garde seulement « oui » ou « pas encore » (frSet().frAge = { no: true, min }), jamais un jour : elle redemande au serveur, qui garde
// le 1er du mois après l'anniversaire (arrondi, pour ne pas redonner la date de naissance) et ouvre Amis tout seul ce jour-là.
const cmAgeOf = k => { const b = new Date(k + "T12:00:00"), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; };
function cmAgeSt() { const a = frSet().frAge || null; if (a && a.ok) return "ok"; if (a && (a.no || a.from)) { cmAgeRe(); return "wait"; } return ""; }
// « pas encore » : on redemande au serveur (au plus une fois toutes les 10 minutes, en ouvrant Communauté) ; le jour venu, Amis s'ouvre
function cmAgeRe() {
  if (S.cmAgeRe && Date.now() - S.cmAgeRe < 600000) return; if (typeof frAvail === "function" && !frAvail()) return; if (navigator.onLine === false) return;
  S.cmAgeRe = Date.now();
  frCall("fr_age_state", { p_pays: typeof pnRegion === "function" ? pnRegion() : "" }).then(r => { if (r && r.ok) { frSetSave({ frAge: { ok: true } }); render(); } }, () => { S.cmAgeRe = Date.now() - 540000; }); // erreur : réessayer dans une minute
}
const cmAgeMin = () => ((frSet().frAge || {}).min || S.cmAgeMin || 16);
function cmAgeWaitH() {
  return `<div class="card cmhello">${cmKet("big")}<p class="b cmht">Amis s'ouvre à ${cmAgeMin()} ans.</p><p class="xs mut">Tout le reste de l'appli marche comme avant. Amis s'ouvrira tout seul le jour venu.</p>
    <button class="ghost cmbig2" data-act="cmAgeAsk">Corriger ma date de naissance</button></div>`;
}
function cmAgeAskH() {
  return `<div class="card cmhello">${cmKet("big")}<p class="b cmht">Ta date de naissance</p><p class="xs mut">Amis s'ouvre à ${cmAgeMin()} ans : il faut ta date de naissance pour continuer. Elle n'est pas gardée.</p>
    <button class="cmbig" data-act="cmAgeAsk">Donner ma date</button></div>`;
}
function cmAgeSheet() {
  const b = S.cmBirth || "", a = b ? cmAgeOf(b) : null, ok = a != null && a >= 0 && a < 120;
  return `<h2 style="margin:0 0 6px">Ta date de naissance</h2><p class="xs mut" style="margin:0 0 12px">Amis s'ouvre à ${cmAgeMin()} ans. Elle sert seulement à le vérifier : elle n'est pas gardée.</p>
    <input id="cmBirth" type="date" min="1900-01-01" max="${todayKey()}" value="${esc(b)}" aria-label="Date de naissance" style="width:100%">
    ${ok ? `<div class="card cmagecalc"><p class="b">Tu as ${a} an${a > 1 ? "s" : ""}.</p><p class="xs mut">C'est bien ton âge ?</p></div>
      <button class="cmbig" data-act="cmAgeOk">Oui, c'est ça</button><button class="ghost cmbig2" data-act="cmAgeFix">Corriger</button>` : `<button class="cmbig" disabled>Valider</button>`}`;
}
document.addEventListener("change", ev => { const el = ev.target; if (el && el.id === "cmBirth") { S.cmBirth = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : ""; el.blur(); renderSheet(); } });
(function () {
  const st0 = ACT.cmStart;
  const ask = then => { S.cmBirth = ""; S.cmAgeThen = then; openSheet(cmAgeSheet); };
  ACT.cmStart = async function () {
    const self = this, a = arguments, go = () => st0.apply(self, a);
    if (cmAgeSt() === "ok") return go();
    if (cmAgeSt() === "wait") { render(); return; }
    let r = null; try { r = await frCall("fr_age_state", { p_pays: typeof pnRegion === "function" ? pnRegion() : "" }); } catch (e) { toast(frErr(e)); return; }
    S.cmAgeMin = (r && r.min) || 16;
    if (r && r.ok) { frSetSave({ frAge: { ok: true } }); return go(); }
    if (r && r.set && r.from) { frSetSave({ frAge: { no: true, min: r.min } }); render(); return; } // jamais le jour : il redonnerait presque la date
    ask(go);
  };
  Object.assign(ACT, {
    cmAgeAsk: () => ask(() => { FR.ageNo = false; if (frOn()) { FR.me = undefined; FR._kick = false; frSoon(0); render(); } else st0(); }),
    cmAgeFix: () => { S.cmBirth = ""; renderSheet(); const i = document.getElementById("cmBirth"); if (i) i.focus(); },
    cmAgeOk: async () => {
      const b = S.cmBirth; if (!b) return; let r;
      try { r = await frCall("fr_age_set", { p_birth: b, p_pays: typeof pnRegion === "function" ? pnRegion() : "" }); } catch (e) { toast(frErr(e)); return; }
      S.cmBirth = ""; closeSheet(); if (!r) { toast("Réessaie dans un moment"); return; } // la date n'est gardée nulle part, même pas ici
      if (r.ok) { frSetSave({ frAge: { ok: true } }); FR.ageNo = false; const t = S.cmAgeThen; S.cmAgeThen = null; if (t) t(); else render(); return; }
      frSetSave({ frAge: { no: true, min: r.min }, friendsOn: false }); FR.ageNo = false; S.cmAgeThen = null; /* ce qui a été touché (S.cmAfter) se fera quand Amis s'ouvrira */ S.tab = "amis"; S.cmT = "amis"; render();
    }
  });
})();
(function () {
  if (document.getElementById("cmcssA")) return; const st = document.createElement("style"); st.id = "cmcssA";
  st.textContent = `#cmBirth{font-size:18px;padding:12px;border-radius:12px}.cmagecalc{margin:12px 0 8px;text-align:center;padding:12px}.cmagecalc .b{font-size:20px;margin:0}`;
  document.head.appendChild(st);
})();

