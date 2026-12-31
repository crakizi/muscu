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
  const tk = todayKey(), from = addDays(tk, -13), ses = {};
  workouts().forEach(w => { if (w.live || !w.end || w.end - w.start < CM_MIN) return; const k = dateKey(new Date(w.start)); if (k >= from && k <= tk) ses[k] = (ses[k] || 0) + 1; });
  return [...Array(14)].map((_, i) => { const k = addDays(from, i); return { day: k, seances: Math.min(ses[k] || 0, 10), noted: ((day(k) || {}).entries || []).length > 0 }; });
}
const CM_MIN = 10 * 60e3; // une séance compte dans le classement et les défis à partir de 10 minutes (rangement du 31/12, remplace 15)
const CM_SIG = "muscu_cm_days"; // ce qui a déjà été envoyé (par compte), pour n'envoyer que ce qui change
async function cmSyncDays() {
  if (!frOn() || !FR.me || !navigator.onLine || FR.cm.syncing) return;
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
  if (!frAvail()) return head + `<div class="card cmhello">${cmKet("big")}<p class="b">La communauté arrive bientôt</p><p class="xs mut">Pour partager avec tes amis, crée d'abord ton compte (Réglages › Synchronisation).</p></div>`;
  if (!frOn()) return head + cmHelloH(true);
  if (FR.me === undefined) { frKick(); return head + `<div class="card"><p class="sm">${!navigator.onLine ? "Connecte-toi à internet pour créer ton profil Amis (une seule fois)." : FR.err ? esc(FR.err) : "Chargement…"}</p>${FR.err && navigator.onLine ? `<button class="sec small" data-act="frRetry">Réessayer</button>` : ""}</div>`; }
  if (!FR.me) return head + `<div class="card cmhello">${cmKet("big")}<p class="b">Crée ton profil Amis</p><p class="xs mut">Un prénom et un pseudo. Tes amis acceptés voient seulement ce que tu choisis.</p><button class="cmbig" data-act="cmSetup">Créer mon profil</button></div>`;
  setTimeout(cmSyncDays, 0);
  if (S.cmFeed) return head + frFeedH().replace('data-act="amisBack"', 'data-act="cmFeedX"'); // le fil complet (lot 2) : publications, commentaires, Copier
  if (S.cmU) { const p = FR.people[S.cmU]; if (p && p.status === "friends") return head + cmUserH(S.cmU); S.cmU = null; }
  const t = CM_TABS.some(x => x[0] === S.cmT) ? S.cmT : "amis";
  const body = t === "classement" ? cmBoardH() : t === "defis" ? cmDefisH() : t === "groupes" ? cmGroupsH() : cmAmisH();
  return head + frOffH() + cmFolderH(t) + `<div class="cmpage" role="tabpanel">${body}</div>`;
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
  return `<h3 class="hsec cmsec">Demandes</h3><div class="card">${rq.map(p => `<div class="fr-person2">${cmAv(p)}<div class="grow"><div class="sm b">${esc(frName(p))}</div><div class="xs mut">@${esc(p.pseudo)}${p.mutual ? ` · ${frPl(p.mutual, "ami en commun", "amis en commun")}` : ""}</div></div>
    <button class="small" data-act="frAnswer" data-v="${p.user_id}" data-ok="1">Accepter</button><button class="sec small" data-act="frAnswer" data-v="${p.user_id}" data-ok="" aria-label="Refuser ${esc(frName(p))}">Refuser</button></div>`).join("")}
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
  const t = Date.parse(s.created_at) || 0, P = s.payload || {}, ts = s.kind === "workout" && P.start ? P.start : t, dl = CM_DAYL[(new Date(ts).getDay() + 6) % 7];
  if (s.kind === "workout") { const m = cmMuscKeys(P.muscles); return `<button class="cmtile cmtw" data-act="frComments" data-v="${s.id}" aria-label="${esc(s.title || "Séance")}, ${dl}">${m.length && typeof muscleSVG === "function" ? cmBodyH(m) : `<svg viewBox="0 0 24 24" class="cmti">${typeof ICONS !== "undefined" ? ICONS.workout : ""}</svg>`}<i>${dl}</i></button>`; }
  const img = s.photo ? frPhotoURL(s.photo) : "";
  return `<button class="cmtile cmtm" data-act="frComments" data-v="${s.id}" aria-label="${esc(s.title || "Repas")}, ${dl}">${img ? `<img src="${esc(img)}" alt="">` : `<span class="cmti">${typeof PF_FORK !== "undefined" ? PF_FORK : "🍽"}</span>`}<i>${dl}</i></button>`;
}
function cmWeekOf(u) {
  const mon = cmMonTs(), sp = cmSport(), fo = cmFood();
  return (FR.feed || []).filter(s => s.owner === u && (Date.parse(s.created_at) || 0) >= mon && ((sp && s.kind === "workout") || (fo && ["meal", "recipe"].includes(s.kind))));
}
function cmLastShare(u) { return (FR.feed || []).filter(s => s.owner === u && s.kind !== "record").sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0))[0] || null; }
function cmClapH(u, cls) {
  const s = cmLastShare(u); if (!s) return `<button class="ghost cmclap ${cls || ""}" disabled aria-label="Rien à applaudir pour l'instant">👏</button>`;
  const on = s.my_reaction === "👏";
  return `<button class="ghost cmclap ${on ? "on" : ""} ${cls || ""}" data-act="frReact" data-v="${s.id}" data-e="👏" aria-pressed="${on}" aria-label="Bravo à ${esc(frName(FR.people[u]))}">👏</button>`;
}
function cmAmisH() {
  const fr = frFriends().slice().sort((a, b) => cmWeekOf(b.user_id).length - cmWeekOf(a.user_id).length || frName(a).localeCompare(frName(b), "fr"));
  if (!FR.loaded) frKick();
  if (!fr.length) return cmReqH() + cmHelloH(false);
  const rows = fr.map(p => { const w = cmWeekOf(p.user_id).slice(0, 4), tiles = w.map(cmTileH).join("") + `<span class="cmtile cmt0"></span>`.repeat(4 - w.length);
    return `<div class="cmfr"><button class="cmfrh" data-act="cmUser" data-v="${p.user_id}">${cmAv(p)}<span class="grow"><span class="sm b">${esc(frName(p))}</span><span class="xs mut">${w.length ? frPl(w.length, "partage", "partages") + " cette semaine" : "Rien partagé cette semaine"}</span></span></button>${cmClapH(p.user_id)}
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
  const nm = r => r.me ? "Toi" : esc(frName(r)), pod = [L[1], L[0], L[2]].filter(Boolean);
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
  return `<div class="cmbar${n > 16 ? " fine" : ""}" role="img" aria-label="Toi ${d.my_n}, ${esc(frName(d))} ${d.his_n}, objectif ${d.target}">${cells}</div>
    <div class="row between xs cmbarl"><span><i class="dot a"></i>Toi ${d.my_n}</span><span><i class="dot b"></i>${esc(frName(d))} ${d.his_n}</span><span class="mut">${d.my_n + d.his_n} / ${d.target}</span></div>`;
}
function cmDefiBigH(d) {
  const nm = esc(frName(d)), done = d.status === "done", won = d.my_n + d.his_n >= d.target;
  return `<div class="card cmdefi"><div class="cmkets">${cmKet("cmk1")}${cmKet("cmk2")}</div><div class="cmdb">
    <div class="b cmdt">Toi et ${nm}</div><div class="sm mut">${cmDw(d, d.target)} à deux · ${done ? (won ? "réussi 🎉" : "terminé") : esc(cmLeft(d))}</div>${cmBarH(d)}
    ${done ? "" : `<div class="row cmacts"><button class="grow" data-act="cmCheer" data-v="${d.other}">Encourager ${nm}</button><button class="ghost small" data-act="cmDefiStop" data-v="${d.id}">${S.cmStop === d.id ? "Confirmer l'arrêt" : "Arrêter"}</button></div>`}</div></div>`;
}
function cmDefiRowH(d) {
  const nm = esc(frName(d));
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
    <div class="chips">${fr.map(p => `<button class="chip ${F.to === p.user_id ? "on" : ""}" data-act="cmDSet" data-k="to" data-v="${p.user_id}">${esc(frName(p))}</button>`).join("")}</div>
    ${kinds.length > 1 ? `<div class="sm" style="margin:12px 0 6px">Le défi</div><div class="chips">${kinds.map(([v, l]) => `<button class="chip ${k === v ? "on" : ""}" data-act="cmDSet" data-k="kind" data-v="${v}">${l}</button>`).join("")}</div>` : ""}
    <div class="sm" style="margin:12px 0 6px">À deux, en 7 jours</div><div class="chips">${CM_TG[k].map(n => `<button class="chip ${tg === n ? "on" : ""}" data-act="cmDSet" data-k="target" data-v="${n}">${cmDw({ kind: k }, n)}</button>`).join("")}</div>
    <p class="xs mut">Vos ${k === "seances" ? "séances" : "jours notés"} s'additionnent. Il voit seulement le nombre, jamais le détail.</p>
    <button style="width:100%;margin-top:10px" data-act="cmDefiSend"${F.to ? "" : " disabled"}>Envoyer le défi</button>`;
}

// ---------- groupes : lot 4 ----------
function cmGroupsH() {
  return `<div class="card cmhello">${cmKet("big")}<p class="b">Les groupes arrivent bientôt</p><p class="xs mut">Un nom, une couleur, des amis : vous avancerez ensemble vers un même but.</p></div>`;
}

// ---------- page d'un ami : deux blasons face à face, puis la comparaison ----------
function cmUserH(u) {
  const p = FR.people[u], nm = esc(frName(p)); cmCmp(u);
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
    const u = el.dataset.v, p = FR.people[u], nm = frName(p);
    if (p && frCanNudge(p) && frNudge(u)) { toast(`${nm} va recevoir : « ${frName(FR.me)} te motive : on y retourne ? 💪 »`); render(); return; }
    const s = cmLastShare(u);
    if (s && s.my_reaction !== "👏") { ACT.frReact({ dataset: { v: s.id, e: "👏" } }); toast(`👏 envoyé à ${nm}`); return; }
    toast(frNudgedToday(u) || (s && s.my_reaction === "👏") ? `Tu as déjà encouragé ${nm} aujourd'hui` : `${nm} s'est entraîné il y a peu : il est lancé !`);
  },
  cmDefiNew: el => { const fr = frFriends(); if (!fr.length) return; S.cmD = { to: (el && el.dataset.v) || (fr.length === 1 ? fr[0].user_id : null) }; openSheet(cmDefiSheet); },
  cmDSet: el => { const k = el.dataset.k; S.cmD = Object.assign({}, S.cmD, { [k]: k === "target" ? +el.dataset.v : el.dataset.v }); if (k === "kind") S.cmD.target = null; renderSheet(); },
  cmDefiSend: async el => {
    const F = S.cmD || {}; if (!F.to) return; if (!navigator.onLine) { toast("Il faut internet pour lancer un défi"); return; }
    const kinds = [cmSport() && "seances", cmFood() && "jours"].filter(Boolean), k = kinds.includes(F.kind) ? F.kind : kinds[0], tg = CM_TG[k].includes(F.target) ? F.target : CM_TG[k][1];
    el.disabled = true;
    try { const id = await frCall("fr_defi_new", { p_to: F.to, p_kind: k, p_target: tg, p_days: 7 }); if (!id) throw new Error("défi refusé");
      S.cmD = null; closeSheet(); toast(`Défi envoyé à ${frName(FR.people[F.to])} ✓`); S.cmT = "defis"; S.cmU = null; cmStale(); render(); }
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
