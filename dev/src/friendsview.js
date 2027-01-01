// ===================== AMIS (lot 2) : les écrans =====================
// Maquettes « social » 1 à 6 validées le 05/12 : fin de séance (Bravo), Mon profil, Communauté de l'Accueil, fil complet,
// commentaires, ajouter des amis. En plus : demandes, profil d'un ami, Moi VS lui, notifications, réglages, image à partager.
// Pas d'onglet en bas : la Communauté est sur l'Accueil (frCommunityHTML, + « Voir tout » = onglet « amis ») ; tout le reste
// dans Profil › Amis (onglet « friends »). Moteur (file d'attente, serveur, publications) : friends.js.

// ---------- petits morceaux communs ----------
// un seul chargement lancé par l'affichage (ensuite : retour d'internet, retour dans l'app, toutes les minutes) : pas de boucle si le serveur refuse
// l'écran ne se redessine pas tant qu'un champ garde le curseur (isEditing, ui.js) : on le relâche après une action
function frBlur() { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }
function frKick() { if (!FR.busy && !FR._kick) { FR._kick = true; frSoon(0); } }
function frAgo(t) {
  const ms = Date.now() - (typeof t === "number" ? t : Date.parse(t || "")); if (!isFinite(ms)) return "";
  const m = Math.round(ms / 60000); if (m < 1) return "à l'instant"; if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `il y a ${h} h`; const d = Math.round(h / 24); if (d === 1) return "hier"; if (d < 7) return `il y a ${d} j`;
  return new Date(typeof t === "number" ? t : Date.parse(t)).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
const frPl = (n, w, ws) => `${n} ${n > 1 ? (ws || w + "s") : w}`;
const frAvH = (p, cls) => `<span class="fr-av ${cls || ""}" aria-hidden="true">${frInit(p)}</span>`;
const frBack = (act, label, v) => `<button class="ghost amback" data-act="${act}"${v ? ` data-v="${esc(v)}"` : ""} aria-label="Retour">‹</button>${label ? `<span class="fr-backl">${esc(label)}</span>` : ""}`;
const frHeadH = (left, title, right) => `<div class="row between fr-head"><div class="row" style="gap:4px;align-items:center">${left}</div>${right || ""}</div>${title ? `<h1 class="fr-h1">${title}</h1>` : ""}`;
const frOffH = () => !navigator.onLine || !FR.net ? `<div class="banner fr-off">📶 Pas de connexion · tes publications partiront toutes seules dès que tu as internet.</div>` : "";
const frStateH = st => st === "me" ? `<span class="fr-st me">🔒 Moi seul</span>` : st === "sent" ? `<span class="fr-st ok">✓ Envoyée</span>` : st === "fail" ? `<span class="fr-st wait">⚠️ Pas envoyée</span>` : `<span class="fr-st wait">⏳ En attente d'internet</span>`;
const frKg = v => `${String(Math.round(v * 10) / 10).replace(".", ",")} kg`;
function frSetTxt(b, mt) { return frRecVal(Object.assign({ mt }, b || {})); }
function frPrevTxt(p) { return p.prev != null ? (p.mt === "lest" ? `+${frKg(p.prev)}` : frKg(p.prev)) : ""; }
function frSw(act, on, label, sub, extra) {
  return `<label class="fr-sw"><span class="grow"><span class="sm">${label}</span>${sub ? `<span class="xs mut fr-swsub">${sub}</span>` : ""}</span><input type="checkbox" role="switch" data-act="${act}"${extra || ""} ${on ? "checked" : ""}></label>`;
}
// un élément du fil : publication d'un ami (serveur) ou une des miennes (dans mon profil, avec son statut)
function frFind(id) {
  const p = frPost(id); if (p && !p.gone && FR_UUID.test(p.id) && Object.prototype.hasOwnProperty.call(FR_KIND, p.kind)) return frMineItem(p);
  let s = (FR.feed || []).find(x => x.id === id); if (s) return s;
  for (const u of Object.keys(FR.own)) { s = FR.own[u].find(x => x.id === id); if (s) return s; }
  return null;
}
function frMineItem(p) {
  const srv = (FR.feed || []).find(x => x.id === p.id) || {};
  return { id: p.id, owner: frMeId(), name: FR.me && FR.me.name, pseudo: FR.me && FR.me.pseudo, kind: p.kind, section: p.section, ref: p.ref, title: p.title, summary: p.summary,
    payload: frPay(p.kind, p.payload) || {}, photo: p.photo && p.photo.path, photos: p.photo && p.photo.path ? [p.photo.path].concat((p.more || []).map(m => m.path)) : [], more: p.more || [], created_at: new Date(frMs(p.created) || Date.now()).toISOString(), reactions: srv.reactions || {}, my_reaction: srv.my_reaction || null,
    comments: srv.comments || 0, mine: true, state: frPostState(p) };
}
function frTouch(id, fn) { // même publication dans toutes les listes en mémoire (réaction, commentaire ajouté…)
  (FR.feed || []).forEach(x => { if (x.id === id) fn(x); }); Object.values(FR.own).forEach(l => l.forEach(x => { if (x.id === id) fn(x); })); frIndex();
}
// cartes : séance, record, programme / recette / repas / diète
const FR_COPY = { workout: "Copier", program: "Copier", recipe: "Copier", meal: "Copier", diet: "Copier" };
function frReactH(s) {
  const R = s.reactions || {}, mine = s.my_reaction, ks = Object.keys(R).filter(e => R[e] > 0).sort((a, b) => R[b] - R[a]), n = +s.comments || 0;
  return `<div class="fr-acts">${ks.map(e => `<button class="fr-rx${e === mine ? " on" : ""}" data-act="frReact" data-v="${esc(s.id)}" data-e="${esc(e)}" aria-pressed="${e === mine}" aria-label="Réagir ${esc(e)}">${esc(e)} ${+R[e] || 0}</button>`).join("")}
    ${ks.length ? "" : FR_EMOJI.slice(0, 3).map(e => `<button class="fr-rx" data-act="frReact" data-v="${s.id}" data-e="${e}" aria-label="Réagir ${e}">${e}</button>`).join("")}
    <button class="fr-rx add" data-act="frPick" data-v="${s.id}" aria-label="Choisir une réaction">＋😀</button>
    <button class="fr-rx com" data-act="frComments" data-v="${s.id}">💬 ${n ? frPl(n, "commentaire") : "Commenter"}</button>
</div>`;
}
function frCardH(s, o) {
  o = o || {}; const K = FR_KIND[s.kind] || FR_KIND.workout, P = s.payload || {}, who = s.mine ? "Toi" : frVu(s);
  const img = s.photo || s.mine ? frPhotoURL(s.photo, s.mine ? s.id : null) : "";
  const head = `<div class="fr-ph"><button class="fr-av" data-act="frUser" data-v="${esc(s.owner)}" aria-label="Profil de ${esc(who)}">${frInit(s)}</button>
    <div class="grow"><div class="sm"><b>${esc(who)}</b>${s.kind === "record" ? " · nouveau record 🏆" : ` · ${esc(K[2].toLowerCase())}`}</div><div class="xs mut">${esc(frAgo(s.created_at))}${s.mine ? ` · ${frStateH(s.state)}` : ""}</div></div>
    ${!s.mine && !s.cut && FR_COPY[s.kind] && !o.noActs ? `<button class="sec small fr-copy" data-act="frCopy" data-v="${s.id}">${S.frConfirm === "copy" + s.id ? "Remplacer ma diète ?" : "Copier"}</button>` : ""}
    <button class="ghost fr-more" data-act="frMenu" data-v="${s.id}" aria-label="Plus d'options">⋯</button></div>`;
  let body = "";
  if (s.kind === "workout") {
    const ex = frListe(P.ex), open = S.frExOpen === s.id, recIds = new Set(frListe(P.recs).map(r => r.exId)), shown = open ? ex : ex.slice(0, 3);
    body = `<div class="fr-tt">${esc(frTitre(s))}</div>
      <div class="fr-stats"><div><span class="xs mut">Durée</span><b>${esc(fmtDurH((P.dur || 0) * 60000))}</b></div><div><span class="xs mut">${P.vol ? "Volume" : "Séries"}</span><b>${P.vol ? esc((+P.vol || 0).toLocaleString("fr-FR")) + " kg" : +P.sets || 0}</b></div><div><span class="xs mut">Records</span><b>${(P.recs || []).length} 🏆</b></div></div>
      ${img ? `<img class="fr-img" src="${esc(img)}" alt="Photo de la séance">` : ""}
      <div class="fr-best">${shown.map(e => `<div class="fr-bl"><span class="sm grow">${esc(frEx(e.name, e.id))}</span><span class="sm mut">${esc(frPl(+e.n || 0, "série"))} · ${esc(frSetTxt(e.best, e.mt))}${recIds.has(e.id) ? " 🏆" : ""}</span></div>`).join("")}
      ${ex.length > 3 ? `<button class="ghost xs fr-moreex" data-act="frMoreEx" data-v="${s.id}">${open ? "Moins" : `+${frPl(ex.length - 3, "exercice")}`}</button>` : ""}</div>
      ${(P.muscles || []).length ? `<div class="fr-mus">${P.muscles.map(m => `<span class="fr-chip">${esc(m)}</span>`).join("")}</div>` : ""}
      ${+P.streak >= 2 ? `<div class="xs fr-streak">🔥 ${+P.streak} semaines d'affilée</div>` : ""}`;
  } else if (s.kind === "record") {
    const v = frRecVal(P);
    body = `<div class="fr-rec"><div class="sm">${esc(frEx(P.name || s.title, P.exId))}</div><div class="fr-val">${esc(v || frRecLabel(P))}</div><div class="xs mut">${esc(frRecLabel(P))}${frPrevTxt(P) ? ` · avant ${esc(frPrevTxt(P))}` : ""}</div></div>`;
  } else {
    body = `<div class="row fr-food"><span class="fr-ic" aria-hidden="true">${K[0]}</span><div class="grow"><div class="b sm">${esc(frTitre(s))}</div><div class="xs mut">${esc(s.summary || "")}</div></div></div>`;
  }
  return `<div class="card fr-post" data-u="${K[1] === "food" ? (s.kind === "diet" ? "nutrition" : "cuisine") : "muscu"}">${head}${body}${o.noActs ? "" : frReactH(s)}</div>`;
}

// ---------- Profil : la carte « Amis » ----------
function frProfileCard() {
  if (typeof Sync === "undefined") return ""; // app locale (sans serveur)
  if (!frAvail()) return `<div class="card fr-pcard"><div class="grow"><h2 style="margin:0">Amis</h2><div class="xs mut">Pour partager tes séances avec tes amis, crée d'abord ton compte (Synchronisation, plus bas).</div></div></div>`;
  if (!frOn()) return `<div class="card fr-pcard row between"><div><h2 style="margin:0">Amis</h2><div class="xs mut">Désactivé · rien n'est partagé</div></div><button class="sec small" data-act="frEnable">Activer</button></div>`;
  const n = frFriends().length, b = frBadge();
  return `<div class="card fr-pcard entry" data-act="frGo" data-v="" role="button" tabindex="0"><div class="grow"><h2 style="margin:0">Amis${b ? ` <span class="fr-dot">${b}</span>` : ""}</h2>
    <div class="xs mut">${FR.me ? `${frPl(n, "ami")} · @${esc(frMot(FR.me.pseudo))}` : "À configurer"}</div></div><div class="mut">›</div></div>`;
}

// ---------- Profil › Amis (onglet « friends ») ----------
function viewFriends() {
  if (!frOn()) { S.tab = "profile"; return viewProfile(); }
  const v = S.frV || "";
  if (FR.me === undefined) {
    frKick();
    return frHeadH(frBack("frHome", "Profil"), "Amis") + frOffH() + `<div class="card"><p class="sm">${!navigator.onLine ? "Connecte-toi à internet pour créer ton profil Amis (une seule fois)." : FR.err ? esc(FR.err) : "Chargement…"}</p>
      ${FR.err && navigator.onLine ? `<button class="sec small" data-act="frRetry">Réessayer</button>` : ""}</div>`;
  }
  if (!FR.me || v === "setup") return frSetupH();
  if (v === "add") return frAddH();
  if (v === "req") return frReqH();
  if (v === "list") return frListH();
  if (v === "inbox") return frInboxH();
  if (v === "set") return frSetH();
  if (v.startsWith("u:")) return frUserH(v.slice(2));
  if (v.startsWith("vs:")) return frVsH(v.slice(3));
  return frMeH();
}
// première fois : prénom, @pseudo (unique), ville (facultative)
function frSetupH() {
  const e = FR.me || {}, f = S.frSetup || {}, ps = f.ps != null ? f.ps : e.pseudo || "";
  const chk = S.frPsOk == null || !ps ? "" : S.frPsOk ? `<span class="xs fr-ok">✓ @${esc(frMot(ps))} est libre</span>` : frPsTakenH();
  return frHeadH(frBack(FR.me ? "frGo" : "frHome", FR.me ? "Amis" : "Profil", FR.me ? "set" : ""), FR.me ? "Mon profil Amis" : "Crée ton profil Amis") + frOffH() + (FR.err ? `<div class="banner err">${esc(FR.err)}</div>` : "") +
    `<div class="card fr-setup"><p class="xs mut">Ton identifiant sert à te trouver (jamais ton prénom). Tes séances, ta ville et tes publications : seulement tes amis acceptés. Jamais public.</p>
      <label for="frName">Prénom</label><input id="frName" maxlength="40" autocomplete="given-name" placeholder="ex. Alex" value="${esc(f.name != null ? f.name : e.name || "")}">
      <label for="frPs">Pseudo</label><div class="fr-at"><span>@</span><input id="frPs" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="ex. alex.fit" value="${esc(ps)}"></div>
      <div id="frPsChk">${chk}</div><p class="xs mut" style="margin:2px 0 0">3 à 20 caractères : lettres minuscules, chiffres, point, tiret bas. Il sert à te retrouver.</p>
      <label for="frCity">Ville <span class="mut">(facultatif)</span></label><input id="frCity" maxlength="40" autocomplete="address-level2" placeholder="ex. Lyon" value="${esc(f.city != null ? f.city : e.city || "")}">
      <button style="width:100%;margin-top:12px" data-act="frSaveProfile">${FR.me ? "Enregistrer" : "Créer mon profil"}</button></div>`;
}
(function frPsCss() { if (document.getElementById("frpscss")) return; const st = document.createElement("style"); st.id = "frpscss";
  st.textContent = ".fr-psideas{border-radius:12px;background:var(--card2,rgba(127,127,127,.08));overflow:hidden}.fr-psidea{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:48px;padding:0 14px;font-weight:600;background:none;border:0;border-bottom:1px solid var(--line,rgba(127,127,127,.18));color:inherit;text-align:left}.fr-psidea:last-child{border-bottom:0}";
  document.head.appendChild(st); })();
// pseudo pris (maquette 20 du 3e tour) : « Déjà pris », puis jusqu'à 3 identifiants libres proposés par le serveur ; en toucher un le met dans la case
function frPsTakenH() {
  const L = S.frPsIdeas || [];
  return `<span class="xs fr-bad">Déjà pris</span>${L.length ? `<p class="sm b" style="margin:10px 0 4px">Libres en ce moment</p><div class="fr-psideas">${L.map(x => `<button class="fr-rowbtn fr-psidea" data-act="frPsUse" data-v="${esc(x.p)}">@${esc(frMot(x.p))}<span class="mut">›</span></button>`).join("")}</div>` : ""}`;
}
const frPsNow = () => ($("#frPs")?.value || "").trim().toLowerCase().replace(/^@/, "");
async function frPsIdeas(ps) {
  let L = []; try { L = (await frCall("fr_pseudo_ideas", { p_pseudo: ps })) || []; } catch (e) {}
  if (frPsNow() !== ps) return; S.frPsIdeas = L;
  const c = $("#frPsChk"); if (c && S.frPsOk === false) c.innerHTML = frPsTakenH();
}
ACT.frPsUse = el => { const i = $("#frPs"); if (!i) return; i.value = el.dataset.v; S.frSetup = Object.assign(S.frSetup || {}, { ps: el.dataset.v, name: ($("#frName")?.value || "").trim(), city: ($("#frCity")?.value || "").trim() }); /* le prénom tapé reste */ S.frPsOk = true; S.frPsIdeas = [];
  const c = $("#frPsChk"); if (c) c.innerHTML = `<span class="xs fr-ok">✓ @${esc(frMot(el.dataset.v))} est libre</span>`; };
// Mon profil (maquette 2) : mes publications et leur statut
function frMeH() {
  const me = FR.me, n = frFriends().length, rq = frRequests().length, unread = (FR.inbox || []).filter(x => !x.read && x.kind !== "request").length;
  const posts = frPosts(), last = frLastUnshared();
  const rows = posts.map(p => { const it = frMineItem(p), st = it.state, R = it.reactions || {}, nr = Object.values(R).reduce((a, b) => a + b, 0), K = FR_KIND[p.kind] || FR_KIND.workout;
    return `<div class="fr-mrow"><span class="fr-ic" aria-hidden="true">${K[0]}</span><button class="grow fr-mmain" data-act="frComments" data-v="${p.id}"><span class="sm b">${esc(frTitre(p))}</span>
      <span class="xs mut">${esc(frAgo(p.created))} · ${frStateH(st)}${st === "sent" ? ` · 👏 ${nr} · 💬 ${it.comments || 0}` : ""}</span></button>
      <button class="ghost fr-more" data-act="frMenu" data-v="${p.id}" aria-label="Plus d'options pour ${esc(frTitre(p))}">⋯</button></div>`; }).join("");
  return frHeadH(frBack("frHome", "Profil"), "", `<button class="ghost fr-gear" data-act="frGo" data-v="set" aria-label="Réglages Amis">⚙️</button>`) + frOffH() + (FR.err ? `<div class="banner err">${esc(FR.err)}</div>` : "") +
    `<div class="card fr-me"><div class="row" style="gap:12px;align-items:center">${frAvH(me, "fr-big")}<div class="grow"><h1 style="margin:0">${esc(frVu(me))}</h1>
      <div class="sm mut">@${esc(frMot(me.pseudo))}${me.city ? ` · ${esc(frMot(me.city))}` : ""}</div><button class="ghost fr-nfr" data-act="frGo" data-v="list">${frPl(n, "ami")} ›</button></div></div>
      <div class="row fr-mebtn"><button class="grow" data-act="frGo" data-v="add">＋ Ajouter des amis</button><button class="sec grow" data-act="frGo" data-v="req">Demandes${rq ? ` <span class="fr-dot">${rq}</span>` : ""}</button></div></div>
    ${unread ? `<button class="card fr-notif" data-act="frGo" data-v="inbox">🔔 ${frPl(unread, "nouvelle notification", "nouvelles notifications")} <span class="mut">›</span></button>` : ""}
    ${last ? `<div class="card fr-last row between"><div class="grow"><div class="sm b">Partager ta dernière séance ?</div><div class="xs mut">${esc(frMot(last.name) || "Séance")} · ${esc(frAgo(last.end || last.start))}</div></div>
      <button class="small" data-act="frBravo" data-v="${esc(last._id)}">Partager</button><button class="ghost small" data-act="frSkipLast" data-v="${esc(last._id)}" aria-label="Ne pas partager">✕</button></div>` : ""}
    <div class="row between fr-sec"><h3 class="hsec">Mes publications</h3><button class="hlink" data-act="frFeedOpen">Communauté ›</button></div>
    <div class="card fr-mine">${rows || `<p class="sm mut">Rien pour l'instant. À la fin d'une séance, tu pourras la partager (avec une photo si tu veux). Tes records partent tout seuls${frSet().frRecAuto === false ? " (désactivé dans les réglages)" : ""}.</p>`}</div>
    <p class="xs mut fr-never">Jamais partagés : poids, mensurations, photos du corps, calories de la journée, pas, santé, notes perso.</p>`;
}
// dernière séance terminée, pas encore partagée (pour l'app iPhone, où la séance est native, et pour « Plus tard »)
function frLastUnshared() {
  const w = workouts().find(x => !x.live && x.end); if (!w || Date.now() - w.end > 7 * 864e5 || !(w.ex || []).some(e => workSets(e).length)) return null;
  const id = frUuid(`${frMeId()}:w:${w._id}`); if (Store.get(FR_FP + id) || (frSet().frSkip || []).includes(w._id)) return null;
  return w;
}
// Suggestions par les contacts : fermées pour l'instant (relecture sécurité). Qui les a déjà activées garde le bouton « Désactiver ».
const FR_CONTACTS_OPEN = false;
// Ajouter des amis (maquette 6) : pseudo, lien, QR code, code, suggestions (amis d'amis, contacts)
function frAddH() {
  const res = S.frRes, q = S.frQ || "", sug = S.frSug;
  if (sug === undefined && navigator.onLine) { S.frSug = null; frCall("fr_suggest").then(r => { S.frSug = r || []; frPaint(); }).catch(() => { S.frSug = []; }); }
  const st = frSet(), contactsOn = !!st.frContacts;
  return frHeadH(frBack("frGo", "Amis", ""), "Ajouter des amis") + frOffH() +
    `<div class="card fr-search"><input id="frQ" type="search" autocomplete="off" autocapitalize="none" placeholder="Rechercher un identifiant (@pseudo)" value="${esc(q)}" aria-label="Rechercher un identifiant">
      <div id="frRes">${frResH(res, q)}</div></div>
    <div class="row fr-inv"><button class="sec grow" data-act="frInvite">🔗 Inviter par lien</button><button class="sec grow" data-act="frQRShow">▦ Mon QR code</button></div>
    <details class="card fr-code"${S.frPrefill ? " open" : ""}><summary class="sm">J'ai un code d'invitation</summary><div class="row" style="gap:8px;margin-top:8px"><input id="frCode" placeholder="Code (8 caractères)" autocapitalize="characters" style="flex:1" value="${esc(S.frPrefill || "")}"><button data-act="frAdd">Ajouter</button></div></details>
    ${(sug || []).length ? `<h3 class="hsec fr-sec">Suggestions</h3><div class="card">${sug.map(p => frPersonH(p, p.why === "contact" ? "Dans tes contacts" : "")).join("")}</div>` : ""}
    ${FR_CONTACTS_OPEN || contactsOn ? `<div class="card fr-contacts"><div class="sm b">Suggestions depuis tes contacts</div>
      <p class="xs mut">Seulement si ton ami l'a activé aussi. Ton téléphone n'envoie pas les numéros tels quels, mais une empreinte de chacun ; elle n'est montrée à personne.</p>
      ${contactsOn ? `<div class="row between"><span class="xs fr-ok">✓ Activé</span><button class="ghost small" data-act="frContactsOff">Désactiver</button></div>`
        : frContactsAvail() ? `${S.frPhone ? `<label for="frTel">Ton numéro (pour que tes amis te trouvent)</label><input id="frTel" type="tel" autocomplete="tel" placeholder="06 12 34 56 78"><button style="width:100%;margin-top:8px" data-act="frContactsGo">Choisir mes contacts</button>` : `<button class="sec" style="width:100%" data-act="frContactsOn">Activer mes contacts</button>`}`
        : `<button class="sec" style="width:100%" disabled>Activer mes contacts · bientôt sur iPhone</button>`}</div>` : ""}`;
}
function frPersonH(p, why) {
  const st = p.status === "friends" ? `<span class="xs fr-ok">Ami ✓</span>` : p.status === "sent" ? `<button class="sec small" disabled>En attente</button>`
    : p.status === "received" ? `<button class="small" data-act="frAnswer" data-v="${p.user_id}" data-ok="1">Accepter</button>`
    : frQueued("req:" + p.user_id) ? `<button class="sec small" disabled>En attente</button>` : `<button class="small" data-act="frRequest" data-v="${p.user_id}">Ajouter</button>`;
  const sub = [`@${frMot(p.pseudo)}`, p.city ? frMot(p.city) : "", p.mutual ? frPl(p.mutual, "ami en commun", "amis en commun") : "", why].filter(Boolean).map(esc).join(" · ");
  return `<div class="fr-person2">${frAvH(p)}<div class="grow"><div class="sm b">${esc(frVu(p))}</div><div class="xs mut">${sub}</div></div>${st}</div>`;
}
function frResH(res, q) {
  if (!q || q.replace(/^@/, "").trim().length < 3) return `<p class="xs mut" style="margin:8px 2px 0">Au moins 3 lettres.</p>`;
  if (res == null) return `<p class="xs mut" style="margin:8px 2px 0">${navigator.onLine ? "Recherche…" : "Pas de connexion : la recherche revient avec internet."}</p>`;
  return res.length ? res.map(p => frPersonH(p)).join("") : `<p class="xs mut" style="margin:8px 2px 0">Personne trouvé. Invite-le avec ton lien ou ton QR code.</p>`;
}
// Demandes : reçues (Accepter / Refuser) et envoyées
function frReqH() {
  const rq = frRequests(), sent = frSent();
  return frHeadH(frBack("frGo", "Amis", ""), "Demandes") + frOffH() +
    `<div class="card">${rq.map(p => `<div class="fr-person2">${frAvH(p)}<div class="grow"><div class="sm b">${esc(frVu(p))}</div><div class="xs mut">@${esc(frMot(p.pseudo))}${p.city ? ` · ${esc(frMot(p.city))}` : ""}${p.mutual ? ` · ${frPl(p.mutual, "ami en commun", "amis en commun")}` : ""}</div></div>
      <button class="small" data-act="frAnswer" data-v="${p.user_id}" data-ok="1">Accepter</button><button class="sec small" data-act="frAnswer" data-v="${p.user_id}" data-ok="">Refuser</button><button class="ghost small fr-more" data-act="frModOpen" data-k="q${p.user_id}" aria-label="Signaler ou bloquer ${esc(frVu(p))}">⋯</button></div>${S.frMod === "q" + p.user_id ? frModH({ k: "q" + p.user_id, u: p.user_id, name: frName(p) }) : ""}`).join("") || `<p class="sm mut">Aucune demande pour l'instant.</p>`}</div>
    ${sent.length ? `<h3 class="hsec fr-sec">Envoyées</h3><div class="card">${sent.map(p => `<div class="fr-person2">${frAvH(p)}<div class="grow"><div class="sm b">${esc(frVu(p))}</div><div class="xs mut">@${esc(frMot(p.pseudo))} · en attente</div></div><button class="ghost small" data-act="frUnfriend" data-v="${p.user_id}">Annuler</button></div>`).join("")}</div>` : ""}`;
}
// Mes amis
function frListH() {
  const fr = frFriends().slice().sort((a, b) => frName(a).localeCompare(frName(b), "fr"));
  return frHeadH(frBack("frGo", "Amis", ""), "Mes amis") + frOffH() + `<div class="card">${fr.map(p => `<button class="fr-person2 fr-rowbtn" data-act="frUser" data-v="${p.user_id}">${frAvH(p)}<span class="grow"><span class="sm b">${esc(frVu(p))}</span><span class="xs mut">@${esc(frMot(p.pseudo))}${p.last_active ? ` · s'est entraîné ${esc(frAgo(p.last_active))}` : ""}</span></span><span class="mut">›</span></button>`).join("")
    || `<p class="sm mut">Pas encore d'amis. Ajoute-les avec leur pseudo, ton lien ou ton QR code.</p><button style="width:100%" data-act="frGo" data-v="add">👤＋ Ajouter des amis</button>`}</div>`;
}
// Notifications (pastille dans l'app ; notification du téléphone : voir docs/domaines/amis.md)
const FR_NTXT = { request: "veut t'ajouter en ami", accept: "a accepté ta demande", reaction: "a réagi", comment: "a commenté", reply: "a répondu à ton commentaire", nudge: "te motive : on y retourne ? 💪", defi: "te lance un défi 🏁", defi_ok: "a accepté ton défi 🏁",
  g_inv: "t'invite dans un groupe", g_meet: "propose de se retrouver", g_defi: "lance un défi au groupe", g_say: "a écrit au groupe", meal: "a mangé la même chose que toi",
  did: "a fait ta séance", cooked: "a cuisiné ta recette" };
// séance faite, recette cuisinée : plusieurs amis pour la même publication = une seule ligne (« 3 amis ont fait ta séance »)
const FR_NTXT_N = { did: "ont fait ta séance", cooked: "ont cuisiné ta recette" };
function frInboxGroup(L0) { const seen = {}, L = []; (L0 || []).forEach(n => { if (FR_NTXT_N[n.kind] && n.share_id) { const k = n.kind + ":" + n.share_id; if (seen[k]) { seen[k]._a.add(n.actor); seen[k].nb = seen[k]._a.size; return; } n = seen[k] = Object.assign({}, n, { _a: new Set([n.actor]), nb: 1 }); } L.push(n); }); return L; } // le même ami deux fois compte pour un
function frInboxH() {
  if ((FR.inbox || []).some(n => !n.read)) { FR.inbox.forEach(n => { n.read = true; }); frQueue("fr_read", {}, "read", false); frCacheSave(); }
  const L = frInboxGroup(FR.inbox);
  return frHeadH(frBack("frGo", "Amis", ""), "Notifications") + frOffH() + `<div class="card">${L.map(n => {
    const t = `<b>${n.nb > 1 ? `${n.nb} amis` : esc(frMot(n.name || n.pseudo) || "Un ami")}</b> ${esc((n.nb > 1 ? FR_NTXT_N[n.kind] : FR_NTXT[n.kind]) || "")}${n.kind === "reaction" && n.emoji ? ` ${esc(n.emoji)}` : ""}${n.title && /reaction|comment|reply|did|cooked/.test(n.kind) ? ` · « ${esc(frTitre({ title: n.title, kind: frExApp(n.title) ? "record" : MEALS.some(k => String(n.title).startsWith(k + " : ")) ? "meal" : "" }))} »` : ""}${/^g_/.test(n.kind) && n.group_name ? ` · « ${esc(frMot(n.group_name))} »` : ""}`;
    const act = n.kind === "meal" ? `data-act="mpInbox"` : /^g_/.test(n.kind) ? (n.group_id && n.kind !== "g_inv" ? `data-act="cmGroupGo" data-v="${n.group_id}"` : `data-act="cmGroupsGo"`) : n.share_id ? `data-act="frComments" data-v="${n.share_id}"` : n.kind === "request" ? `data-act="frGo" data-v="req"` : `data-act="frUser" data-v="${n.actor}"`;
    return `<button class="fr-person2 fr-rowbtn" ${act}>${frAvH(n)}<span class="grow"><span class="sm">${t}</span><span class="xs mut">${esc(frAgo(n.created_at))}</span></span></button>`; }).join("") || `<p class="sm mut">Rien de nouveau.</p>`}</div>
    <p class="xs mut fr-never">Pas de pub ni de message marketing, jamais. Ce que tu reçois se règle dans ⚙️.</p>`;
}
// Profil d'un ami : stats de sa semaine (seulement ce qu'il a publié), Sport / Alimentation, Comparer, Relancer
function frUserH(u) {
  const p = FR.people[u] || (FR.feed || []).find(x => x.owner === u) && Object.assign({ user_id: u }, (FR.feed || []).find(x => x.owner === u)) || null;
  if (u === frMeId()) { S.frV = ""; return frMeH(); }
  if (!p) return frHeadH(frBack("frUserBack", ""), "") + `<div class="card"><p class="sm mut">Ce profil n'est plus visible.</p></div>`;
  if (!FR.own[u] && !S["frL" + u]) { S["frL" + u] = 1; frLoadShares(u).then(() => { S["frL" + u] = 0; }); }
  const all = frDedupe(FR.shares[u] || []), mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const wk = all.filter(s => s.kind === "workout" && (s.payload || {}).start >= mon.getTime()), recW = (FR.shares[u] || []).filter(s => s.kind === "record" && Date.parse(s.created_at) >= mon.getTime()).length;
  const dur = wk.reduce((a, s) => a + ((s.payload || {}).dur || 0), 0), vol = wk.reduce((a, s) => a + ((s.payload || {}).vol || 0), 0);
  const lastW = all.find(s => s.kind === "workout"), streak = lastW ? (lastW.payload || {}).streak || 0 : 0;
  const isFr = p.status === "friends", canN = isFr && frCanNudge(p), done = frNudgedToday(u);
  const sec = S.frSec === "food" ? "food" : "sport", items = all.filter(s => (FR_KIND[s.kind] || [])[1] === sec);
  return frHeadH(frBack("frUserBack", ""), "", `<button class="ghost fr-more" data-act="frUserMenu" data-v="${u}" aria-label="Plus d'options">⋯</button>`) + frOffH() +
    `<div class="card fr-me"><div class="row" style="gap:12px;align-items:center">${frAvH(p, "fr-big")}<div class="grow"><h1 style="margin:0">${esc(frVu(p))}</h1>
      <div class="sm mut">@${esc(frMot(p.pseudo || ""))}${p.city ? ` · ${esc(frMot(p.city))}` : ""}</div>${p.mutual ? `<div class="xs mut">${frPl(p.mutual, "ami en commun", "amis en commun")}</div>` : ""}</div></div>
      <div class="fr-stats fr-wk"><div><span class="xs mut">Séances</span><b>${wk.length}</b></div><div><span class="xs mut">Durée</span><b>${dur ? esc(fmtDurH(dur * 60000)) : "—"}</b></div><div><span class="xs mut">${vol ? "Volume" : "Records"}</span><b>${vol ? esc(vol.toLocaleString("fr-FR")) + " kg" : recW + " 🏆"}</b></div></div>
      <div class="xs mut">Cette semaine, d'après ce qu'il a publié${streak >= 2 ? ` · 🔥 ${streak} semaines d'affilée` : ""}</div>
      ${isFr ? `<div class="row fr-mebtn"><button class="grow" data-act="frGo" data-v="vs:${u}">Comparer</button>${canN || done ? `<button class="sec grow" data-act="frNudge" data-v="${u}"${done ? " disabled" : ""}>${done ? "Relancé ✓" : "Relancer 💪"}</button>` : ""}</div>` : ""}</div>
    <div class="segtabs fr-seg" role="tablist"><button role="tab" aria-selected="${sec === "sport"}" class="${sec === "sport" ? "on" : ""}" data-act="frSec" data-v="sport">🏋️ Sport</button><button role="tab" aria-selected="${sec === "food"}" class="${sec === "food" ? "on" : ""}" data-act="frSec" data-v="food">🍽️ Alimentation</button></div>
    ${FR.own[u] ? items.map(s => frCardH(s)).join("") || `<div class="card"><p class="sm mut">${sec === "sport" ? "Pas encore de séance ni de programme publié." : "Pas encore de diète, de recette ni de repas partagé."}</p></div>` : `<div class="card"><p class="sm mut">${navigator.onLine ? "Chargement…" : "Pas de connexion : son profil revient avec internet."}</p></div>`}`;
}
// Moi VS lui : exercices en commun, 1RM réel et 1RM estimé séparés, écart en % ; pas de machines ni de poulies
function frMyBests() {
  const out = {};
  workouts().forEach(w => { if (w.live) return; (w.ex || []).forEach(e => { if (mtOf(e.id) !== "wr") return;
    workSets(e).forEach(s => { const W = +s.w || 0, R = +s.r || 0; if (!(W > 0 && R > 0)) return; const o = out[e.id] || (out[e.id] = { one: 0, e1: 0 });
      if (R === 1) o.one = Math.max(o.one, W); o.e1 = Math.max(o.e1, e1rm({ w: W, r: R })); }); }); });
  return out;
}
function frHisBests(u) {
  const out = {}, put = (id, name, eq, one, e1) => { const o = out[id] || (out[id] = { one: 0, e1: 0, name, eq }); if (one) o.one = Math.max(o.one, one); if (e1) o.e1 = Math.max(o.e1, e1); };
  let hidden = false;
  (FR.shares[u] || []).forEach(s => { const P = s.payload || {};
    if (s.kind === "workout") { if (P.loads === false) hidden = true; (P.ex || []).forEach(e => { if (e.mt === "wr") put(e.id, e.name, e.eq, e.one, e.e1); }); }
    if (s.kind === "record" && (P.mt || "wr") === "wr" && P.w) put(P.exId, P.name, P.eq, P.type === "one" || +P.r === 1 ? +P.w : 0, +P.e1rm || 0); });
  return { out, hidden };
}
function frVsH(u) {
  const p = FR.people[u]; if (!p) { S.frV = ""; return frMeH(); }
  if (!FR.own[u] && !S["frL" + u]) { S["frL" + u] = 1; frLoadShares(u).then(() => { S["frL" + u] = 0; }); }
  const mine = frMyBests(), { out: his, hidden } = frHisBests(u), skip = id => /^(machine|poulie)$/.test(his[id].eq || frEq(id));
  const ids = Object.keys(his).filter(id => mine[id] && !skip(id)).sort((a, b) => String(his[a].name).localeCompare(String(his[b].name), "fr"));
  const pct = (a, b) => { if (!(a > 0 && b > 0)) return ""; const x = Math.round((a - b) / b * 100); return x > 0 ? `<span class="fr-up">+${x} %</span>` : x < 0 ? `<span class="fr-down">−${-x} %</span>` : `<span class="mut">=</span>`; };
  const line = (lab, a, b) => `<div class="fr-vsr"><span class="xs mut">${lab}</span><b>${a ? frKg(a) : "—"}</b><b>${b ? frKg(b) : "—"}</b><span class="xs">${pct(a, b)}</span></div>`;
  const nm = frVu(p);
  return frHeadH(frBack("frGo", nm, "u:" + u), `Toi <span class="mut">VS</span> ${esc(nm)}`) + frOffH() +
    `<div class="card fr-vs fr-vshead"><div class="fr-vsr"><span></span><b>Toi</b><b>${esc(nm)}</b><span class="xs mut">écart</span></div>
      <p class="xs mut" style="margin:6px 0 0"><b>1RM réel</b> : la charge la plus lourde soulevée en 1 seule rep. <b>1RM estimé</b> : calculé depuis les séries (formule d'Epley). Les machines et les poulies ne sont pas comparées (elles changent d'une salle à l'autre).</p></div>
    ${ids.map(id => `<div class="card fr-vs"><div class="sm b">${esc(frEx(pgKnownExName(id, his[id].name), id))}</div>${line("1RM réel", mine[id].one, his[id].one)}${line("1RM estimé", r0(mine[id].e1), r0(his[id].e1))}</div>`).join("")
      || `<div class="card"><p class="sm mut">${!FR.own[u] ? "Chargement…" : hidden && !Object.keys(his).length ? `${esc(nm)} ne montre pas ses charges.` : "Pas encore d'exercice en commun (barre, haltères, poids du corps) dans ce qu'il a publié."}</p></div>`}`;
}
const pgKnownExName = (id, fb) => { const g = getEx(id); return g.name !== id ? g.name : fb || id; };
// Réglages (Profil › Amis › ⚙️)
function frSetH() {
  const st = frSet(), pr = (FR.me && FR.me.prefs) || {}, on = k => pr[k] !== false;
  if (S.frBl === undefined && navigator.onLine) { S.frBl = null; frCall("fr_blocked").then(r => { S.frBl = r || []; frPaint(); }).catch(() => { S.frBl = []; }); }
  return frHeadH(frBack("frGo", "Amis", ""), "Réglages Amis") + frOffH() +
    `<button class="card fr-pcard fr-pset" data-act="frGo" data-v="setup"><span class="grow" style="display:flex;flex-direction:column;gap:2px"><span class="sm b">Mon profil</span><span class="xs mut">${esc(frVu(FR.me))} · @${esc(frMot(FR.me.pseudo))}${FR.me.city ? ` · ${esc(frMot(FR.me.city))}` : ""}</span></span><span class="mut">›</span></button>
    <div class="card"><h2>Qui voit quoi</h2>
      <div class="sm" style="margin-bottom:6px">Mes séances, par défaut</div><div class="chips"><button class="chip ${st.frVis !== "me" ? "on" : ""}" data-act="frDefVis" data-v="friends">👥 Amis</button><button class="chip ${st.frVis === "me" ? "on" : ""}" data-act="frDefVis" data-v="me">🔒 Moi seul</button></div>
      ${frSw("frSetSw", st.frLoads !== false, "Montrer mes charges", "Sinon tes amis voient tes exercices et tes reps, sans les kilos.", ' data-k="frLoads"')}
      ${frSw("frSetSw", st.frRecAuto !== false, "Partager mes records automatiquement", "Chaque nouveau record part chez tes amis.", ' data-k="frRecAuto"')}
      ${typeof cmBoardOn === "function" ? frSw("frBoard", cmBoardOn(), "Participer au classement et aux défis", CM_JOIN_TXT, "") : ""}
      ${frSw("frPref", on("nudge"), "Mes amis peuvent me relancer", "Une fois par jour au plus, quand tu ne t'es pas entraîné depuis 2 jours.", ' data-k="nudge"')}
      <p class="xs mut fr-never">Jamais partagés : poids, mensurations, photos du corps, calories de la journée, pas, santé, notes perso. Pas de profil public.</p></div>
    <div class="card"><h2>Notifications</h2><p class="xs mut">Une pastille dans l'app.</p>
      ${frSw("frPref", on("n_req"), "Demandes d'amis", "", ' data-k="n_req"')}${frSw("frPref", on("n_react"), "Réactions", "", ' data-k="n_react"')}
      ${frSw("frPref", on("n_com"), "Commentaires et réponses", "", ' data-k="n_com"')}${frSw("frPref", on("n_nudge"), "Relances", "", ' data-k="n_nudge"')}${frSw("frPref", on("n_defi"), "Défis", "", ' data-k="n_defi"')}${frSw("frPref", on("n_group"), "Groupes", "", ' data-k="n_group"')}</div>
    ${FR_CONTACTS_OPEN || st.frContacts ? `<div class="card"><h2>Contacts</h2><div class="row between"><span class="sm">${st.frContacts ? "✓ Activés" : "Désactivés"}</span><button class="ghost small" data-act="frGo" data-v="add">${st.frContacts ? "Gérer" : "Activer"}</button></div></div>` : ""}
    <div class="card"><h2>Personnes bloquées</h2>${S.frBl == null ? `<p class="xs mut">${navigator.onLine ? "Chargement…" : "Avec internet seulement."}</p>` : S.frBl.map(b => `<div class="fr-person2">${frAvH(b)}<div class="grow"><div class="sm b">${esc(frVu(b))}</div><div class="xs mut">@${esc(frMot(b.pseudo))}</div></div><button class="ghost small" data-act="frUnblock" data-v="${b.user_id}">Débloquer</button></div>`).join("") || `<p class="xs mut">Personne.</p>`}</div>
    <button class="danger" style="width:100%;margin-bottom:24px" data-act="frDisable">${S.frConfirm === "off" ? "Confirmer : retirer mon profil et mes publications" : "Désactiver Amis"}</button>`;
}

// ---------- Communauté : le fil complet (onglet « amis », maquette 4) ----------
function frDedupe(list) { // un record déjà dans la carte de sa séance n'a pas sa propre carte
  const ws = new Set(list.filter(s => s.kind === "workout").map(s => s.owner + "|" + s.ref));
  return list.filter(s => !(s.kind === "record" && ws.has(s.owner + "|" + ((s.payload || {}).wid || ""))));
}
function frFeedList() { const me = frMeId(); return frDedupe((FR.feed || []).filter(s => s.owner !== me)); }
var FR_FEED_F = [["all", "Tout"], ["workout", "Séances"], ["record", "Records"], ["food", "Nutrition"]];
function frFeedH() {
  const back = frBack("amisBack", ""), add = `<button class="ghost fr-gear" data-act="frGo" data-v="add" aria-label="Ajouter des amis">👤＋</button>`;
  if (!frOn()) return frHeadH(back, "Communauté") + `<div class="card fr-hero"><div class="amempty-i">👥</div><p class="sm"><b>Partage tes séances avec tes amis</b></p><p class="xs mut">Facultatif et jamais public. Tu peux l'arrêter quand tu veux.</p>
    <button style="width:100%" data-act="${frAvail() ? "frEnable" : "frHome"}">${frAvail() ? "Activer Amis" : "Créer mon compte d'abord"}</button></div>`;
  if (!FR.loaded) frKick();
  const all = frFeedList(), f = S.frFeedF || "all", fr = frFriends(), mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const list = all.filter(s => f === "all" || (f === "food" ? (FR_KIND[s.kind] || [])[1] === "food" : s.kind === f));
  const wk = all.filter(s => s.kind === "workout" && (s.payload || {}).start >= mon.getTime()), who = new Set(wk.map(s => s.owner)).size;
  const hero = `<div class="card fr-hero"><div class="xs fr-hk">Cette semaine</div>${fr.length ? `<div class="fr-hn"><b>${frPl(who, "ami")}</b> sur ${fr.length} ${who > 1 ? "se sont entraînés" : "s'est entraîné"} · ${frPl(wk.length, "séance")}</div>` : `<div class="fr-hn"><b>Ajoute des amis pour voir leurs séances</b></div>`}
    ${fr.length ? "" : `<button style="margin-top:10px" data-act="frGo" data-v="add">👤＋ Ajouter des amis</button>`}</div>`;
  return frHeadH(back, "Communauté", add) + frOffH() + hero +
    (all.length ? `<div class="chips amchips">${FR_FEED_F.map(([k, l]) => `<button class="chip ${k === f ? "on" : ""}" data-act="frFeedF" data-v="${k}">${l}</button>`).join("")}</div>
    ${list.map(s => frCardH(s)).join("") || `<p class="mut sm" style="margin:8px 4px">Rien de ce type pour l'instant.</p>`}` : fr.length ? `<div class="card"><p class="sm mut">Tes amis n'ont encore rien publié.</p></div>` : "");
}
// la page « amis » de l'Accueil (bloc 2, accueil.js) devient la Communauté complète
viewAmis = frFeedH;

// ---------- Accueil › Communauté (maquette 3) : pour la conversation Accueil ----------
// frCommunity(3) = les 3 dernières activités des amis ; frCommunityHTML(3) = le bloc prêt à afficher (« » si Amis est désactivé)
function frCommunity(n) {
  if (!frOn()) return [];
  return frFeedList().filter(s => s.kind === "workout" || s.kind === "record").slice(0, n || 3).map(s => {
    const P = s.payload || {}, who = frVu(s);
    const text = s.kind === "workout" ? `<b>${esc(who)}</b> a terminé <b>${esc(frTitre(s))}</b>` : `<b>${esc(who)}</b> : record au ${esc(frEx(P.name || s.title, P.exId))} <span>${esc(frRecVal(P))}</span>`;
    const sub = s.kind === "workout" ? [fmtDurH((P.dur || 0) * 60000), (P.recs || []).length ? `${(P.recs || []).length} 🏆` : "", frAgo(s.created_at)].filter(Boolean).join(" · ") : frAgo(s.created_at);
    return { id: s.id, owner: s.owner, who, kind: s.kind, text, sub, mine: s.my_reaction || null, item: s };
  });
}
function frCommunityHTML(n) {
  if (!frOn()) return "";
  const L = frCommunity(n || 3), head = `<div class="row between"><h3 class="hsec">Communauté</h3><button class="hlink" data-act="frFeedOpen">Voir tout ›</button></div>`;
  if (!frFriends().length) return `<div class="frc">${head}<div class="card frc-card"><p class="sm" style="margin:0 0 8px">Ajoute des amis pour voir leurs séances</p><button class="small" data-act="frGoAdd">👤＋ Ajouter des amis</button></div></div>`;
  if (!L.length) return `<div class="frc">${head}<div class="card frc-card"><p class="sm mut" style="margin:0">Tes amis n'ont encore rien publié cette semaine.</p></div></div>`;
  return `<div class="frc">${head}<div class="card frc-card">${L.map(x => `<div class="frc-row"><button class="fr-av" data-act="frUser" data-v="${esc(x.owner)}" aria-label="Profil de ${esc(x.who)}">${frInit(x.item)}</button>
    <button class="grow frc-txt" data-act="frComments" data-v="${x.id}"><span class="sm">${x.text}</span><span class="xs mut">${esc(x.sub)}</span></button>
    <button class="fr-rx${x.mine ? " on" : ""}" data-act="frReact" data-v="${x.id}" data-e="${esc(x.mine || "👏")}" aria-label="Réagir">${esc(x.mine || "👏")}${(x.item.reactions || {})[x.mine || "👏"] ? " " + (+x.item.reactions[x.mine || "👏"] || 0) : ""}</button></div>`).join("")}</div></div>`;
}

// ---------- feuilles : fin de séance (maquette 1), commentaires (maquette 5), réactions, menu ⋯, QR code ----------
function frBravoSheet() {
  const B = S.frB || {}, w = Store.get(B.wid); if (!w) return `<p class="sm mut">Séance introuvable.</p>`;
  const b = frBuild("workout", B.wid); if (!b) return `<p class="sm mut">Rien à partager dans cette séance.</p>`;
  const P = b.payload, auto = frSet().frRecAuto !== false, recs = P.recs || [];
  return `<div class="fr-bravo"><div class="fr-bh">Bravo ! 💪</div><h2 style="margin:2px 0 8px">${esc(frMot(b.title))}</h2>
    <div class="fr-stats"><div><span class="xs mut">Durée</span><b>${esc(fmtDurH(P.dur * 60000))}</b></div><div><span class="xs mut">${P.vol ? "Volume" : "Séries"}</span><b>${P.vol ? esc(P.vol.toLocaleString("fr-FR")) + " kg" : P.sets}</b></div><div><span class="xs mut">Records</span><b>${recs.length} 🏆</b></div></div>
    ${recs.map(r => `<div class="fr-brec"><div class="sm">🏆 <b>Nouveau record</b> · ${esc(frEx(r.name, r.exId))} <span>${esc(frRecVal(r))}</span>${frPrevTxt(r) ? ` <span class="mut">(avant ${esc(frPrevTxt(r))})</span>` : ""}</div>
      <div class="xs ${auto ? "fr-ok" : "mut"}">${auto ? "✓ Partagé automatiquement avec tes amis" : "Gardé pour toi (réglable dans Amis › ⚙️)"}</div></div>`).join("")}
    <div class="fr-share2"><div class="sm b" style="margin-bottom:8px">Partager ta séance</div>
      ${(B.photos || []).length ? `<div class="fr-phrow">${B.photos.map((d, i) => `<div class="fr-phprev"><img src="${esc(d)}" alt="Ta photo ${i + 1}"><button class="ghost small" data-act="frBravoPhX" data-v="${i}" aria-label="Retirer la photo ${i + 1}">✕</button></div>`).join("")}</div>` : ""}
      ${(B.photos || []).length < 3 ? `<label class="fr-phbtn" role="button" tabindex="0">📷 ${(B.photos || []).length ? `Ajouter une photo <span class="xs mut">${B.photos.length} sur 3</span>` : `Ajouter une photo <span class="xs mut">facultatif, 3 au plus</span>`}<input type="file" accept="image/*" data-frfile="bravo" hidden></label>` : ""}
      <div class="row between fr-visrow"><span class="sm">Visible par</span><select data-frsel="bravoVis" aria-label="Visible par"><option value="me"${B.vis === "me" ? " selected" : ""}>🔒 Moi seul</option><option value="friends"${B.vis !== "me" ? " selected" : ""}>👥 Amis</option><option value="all" disabled>🌍 Tout le monde · plus tard</option></select></div>
      <button style="width:100%" data-act="frBravoPub"${B.busy ? " disabled" : ""}>Publier</button><button class="ghost" style="width:100%" data-act="frBravoLater">Plus tard</button>
      <p class="xs mut c" style="margin:6px 0 0">${navigator.onLine ? "Elle va dans ton profil, puis chez tes amis." : "Pas de connexion : elle partira toute seule dès que tu as internet."}</p></div></div>`;
}
function frThreadSheet() {
  const id = S.frTh, s = frFind(id), rows = (FR.threads[id] || []).slice(), me = frMeId();
  if (!s) return `<p class="sm mut">Publication introuvable.</p>`;
  frLS.get(FR_OUT, []).filter(o => o.fn === "fr_comment" && o.args.p_share === id && !rows.some(r => r.id === o.args.p_id))
    .forEach(o => rows.push({ id: o.args.p_id, parent_id: o.args.p_parent, user_id: me, name: FR.me && FR.me.name, pseudo: FR.me && FR.me.pseudo, body: o.args.p_body, created_at: new Date().toISOString(), mine: true, can_delete: true, reactions: {}, pending: true }));
  const gone = new Set(frLS.get(FR_OUT, []).filter(o => o.fn === "fr_uncomment").map(o => o.args.p_id));
  const hid = frHid(), L = rows.filter(c => !gone.has(c.id) && !gone.has(c.parent_id) && !hid.has(c.id) && !hid.has(c.parent_id)), top = L.filter(c => !c.parent_id);
  const one = (c, rep) => { const n = Object.values(c.reactions || {}).reduce((a, b) => a + b, 0);
    return `<div class="fr-c${rep ? " rep" : ""}">${frAvH(c, "sm")}<div class="grow"><div class="sm"><b>${esc(c.mine ? "Toi" : frVu(c))}</b> ${esc(frMot(c.body))}</div>
      <div class="xs mut fr-cact">${c.pending ? "⏳ en attente d'internet" : esc(frAgo(c.created_at))} · <button class="ghost xs" data-act="frReply" data-v="${c.parent_id || c.id}" data-n="${esc(c.mine ? "toi" : frName(c))}">Répondre</button>
      · <button class="ghost xs${c.my_reaction ? " on" : ""}" data-act="frCReact" data-v="${c.id}" aria-pressed="${!!c.my_reaction}" aria-label="J'aime">❤️${n ? " " + n : ""}</button>${c.can_delete ? ` · <button class="ghost xs" data-act="frUncom" data-v="${c.id}">Supprimer</button>` : ""}${!c.mine && !c.pending ? ` · <button class="ghost xs" data-act="frModOpen" data-k="c${c.id}" aria-label="Signaler ou bloquer">⋯</button>` : ""}</div>
      ${S.frMod === "c" + c.id ? frModH({ k: "c" + c.id, u: c.user_id, name: frName(c), comment: c.id }) : ""}</div></div>`; };
  const list = top.map(c => one(c) + L.filter(r => r.parent_id === c.id).map(r => one(r, true)).join("")).join("");
  return `<div class="row between"><h2 style="margin:0">Commentaires</h2><button class="ghost" data-act="closeSheet" aria-label="Fermer">✕</button></div>
    <div class="fr-mini">${frAvH(s, "sm")}<div class="grow"><div class="sm"><b>${esc(s.mine ? "Toi" : frVu(s))}</b> · ${esc(frTitre(s))}</div><div class="xs mut">${esc(s.summary || "")}</div></div></div>
    ${frReactH(Object.assign({}, s, { comments: 0 })).replace(/<button class="fr-rx com"[\s\S]*?<\/button>/, "")}
    ${S.frModO && S.frModO.comment && S.frModDone === S.frModO.k ? frModH(S.frModO) : ""}<div class="fr-th">${FR.threads[id] === undefined && navigator.onLine ? `<p class="xs mut">Chargement…</p>` : list || `<p class="xs mut">Pas encore de commentaire. Sois le premier !</p>`}</div>
    <div class="fr-emo">${FR_EMOJI.concat(["🙌", "🏆"]).map(e => `<button class="ghost" data-act="frEmoIns" data-e="${e}" aria-label="Ajouter ${e}">${e}</button>`).join("")}</div>
    ${S.frReply ? `<div class="xs mut">Réponse à ${esc(S.frReplyN === "toi" ? "toi" : frMot(S.frReplyN))} <button class="ghost xs" data-act="frReplyX" aria-label="Annuler la réponse">✕</button></div>` : ""}
    <div class="row fr-cin"><textarea id="frCom" rows="1" maxlength="500" placeholder="Écrire un commentaire…" aria-label="Écrire un commentaire">${esc((S.frDraft || {})[id] || "")}</textarea><button data-act="frSend">Envoyer</button></div>`;
}
function frPickSheet() {
  return `<h2>Réagir</h2><div class="fr-pick">${FR_EMOJI.concat(FR_EMOJI_MORE).map(e => `<button class="ghost" data-act="frReact" data-v="${S.frPk}" data-e="${e}" data-close="1" aria-label="${e}">${e}</button>`).join("")}</div>`;
}
function frMenuSheet() {
  const id = S.frMenu, p = frPost(id);
  if (p && !p.gone) {
    const vis = p.vis === "me" ? "me" : "friends";
    return `<h2 style="margin-bottom:4px">${esc(frTitre(p))}</h2><div class="xs mut" style="margin-bottom:10px">${frStateH(frPostState(p))}</div>
      <div class="sm" style="margin-bottom:6px">Visible par</div><div class="chips"><button class="chip ${vis === "me" ? "on" : ""}" data-act="frVis" data-v="me">🔒 Moi seul</button><button class="chip ${vis === "friends" ? "on" : ""}" data-act="frVis" data-v="friends">👥 Amis</button><button class="chip fr-visall" disabled aria-disabled="true" title="Pas encore ouvert">🌍 Tout le monde · plus tard</button></div>
      ${p.kind === "workout" ? `<label class="sec fr-phbtn" role="button" tabindex="0">📷 ${p.photo ? "Changer la photo" : "Ajouter une photo"}<input type="file" accept="image/*" data-frfile="post" hidden></label>
        ${p.photo && (p.more || []).length < 2 ? `<label class="sec fr-phbtn" role="button" tabindex="0">＋ Ajouter une autre photo <span class="xs mut">${1 + (p.more || []).length} sur 3</span><input type="file" accept="image/*" data-frfile="postmore" hidden></label>` : ""}` : ""}
      ${p.kind === "workout" || p.kind === "record" ? `<button class="sec" style="width:100%;margin-top:8px" data-act="frStory" data-v="${id}">📤 Partager en image</button>` : ""}
      <button class="danger" style="width:100%;margin-top:8px" data-act="frDelPost" data-v="${id}">${S.frConfirm === "del" + id ? "Confirmer : la retirer de chez mes amis" : "Supprimer la publication"}</button>
      ${p.kind === "workout" ? `<p class="xs mut c">La séance reste dans ton historique.</p>` : ""}`;
  }
  const s = frFind(id); if (!s) return S.frModO && S.frModDone === "s" + id ? frModH(S.frModO) : `<p class="sm mut">Publication introuvable.</p>`;
  return `<h2>${esc(frTitre(s))}</h2><button class="sec" style="width:100%" data-act="frUser" data-v="${esc(s.owner)}">Voir le profil de ${esc(frVu(s))}</button>
    ${FR_COPY[s.kind] && !s.cut ? `<button class="sec" style="width:100%;margin-top:8px" data-act="frCopy" data-v="${s.id}">Copier dans mes ${s.kind === "workout" ? "séances" : s.kind === "program" ? "programmes" : s.kind === "diet" ? "diètes" : s.kind === "meal" ? "repas" : "recettes"}</button>` : ""}
    ${frModH({ k: "s" + s.id, u: s.owner, name: frName(s), share: s.id })}`;
}
// signaler ou bloquer, au même endroit que le contenu (commentaire d'un ami d'ami, demande reçue, publication) : relecture sécurité, O5
// signaler cache tout de suite le contenu chez moi, puis propose de bloquer ; le serveur garde une copie de ce qui est signalé
function frModH(o) {
  const bl = `<button class="${S.frModDone === o.k ? "danger" : "sec"} small" data-act="frModBl" data-k="${o.k}" data-u="${esc(o.u)}">${S.frConfirm === "mbl" + o.k ? "Confirmer : bloquer" : "Bloquer"}</button>`;
  if (S.frModDone === o.k) return `<div class="fr-mod" role="group" aria-label="Après le signalement"><p class="xs" style="margin:0 0 6px">Merci, c'est signalé et caché pour toi. Bloquer aussi ${esc(frMot(o.name))} ?</p>
    <div class="row" style="gap:8px">${bl}<button class="ghost small" data-act="frModNo">Non merci</button></div></div>`;
  return `<div class="fr-mod" role="group" aria-label="Signaler ou bloquer"><div class="row" style="gap:8px"><button class="danger small" data-act="frModRep" data-k="${o.k}" data-u="${esc(o.u)}" data-s="${o.share || ""}" data-c="${o.comment || ""}" data-n="${esc(o.name)}">${S.frConfirm === "mrep" + o.k ? "Confirmer le signalement" : "Signaler"}</button>${bl}</div>
    <p class="xs mut" style="margin:4px 0 0">Bloquer : vous ne voyez plus rien l'un de l'autre. Il n'est pas prévenu.</p></div>`;
}
function frModRe() { if (S.sheet) renderSheet(); else render(); }
function frUserMenuSheet() {
  const u = S.frMenuU, p = FR.people[u]; if (!p) return "";
  return `<h2>${esc(frVu(p))}</h2>
    ${p.status === "friends" ? `<button class="sec" style="width:100%" data-act="frUnfriend" data-v="${u}">${S.frConfirm === "rm" + u ? "Confirmer : retirer de mes amis" : "Retirer de mes amis"}</button>` : ""}
    <button class="danger" style="width:100%;margin-top:8px" data-act="frBlock" data-v="${u}">${S.frConfirm === "bl" + u ? "Confirmer : bloquer" : "Bloquer"}</button>
    <p class="xs mut">Bloquer : vous ne voyez plus rien l'un de l'autre, et il ne peut plus te demander en ami. Il n'est pas prévenu.</p>
    <button class="danger" style="width:100%;margin-top:8px" data-act="frReport" data-u="${u}">${S.frConfirm === "rep" + u ? "Confirmer le signalement" : "Signaler"}</button>
    <p class="xs mut fr-contact">Un souci grave ou urgent : écris-nous à ${esc(FR_CONTACT)}.</p>`;
}
function frQRSheet() {
  const link = frInviteLink();
  return `<h2>Mon QR code</h2><p class="xs mut">Ton ami le scanne avec l'appareil photo de son téléphone : l'app s'ouvre sur ta demande d'ami.</p>
    <div class="fr-qrbox">${frQR(link)}</div><div class="c sm">Code : <b>${esc(FR.me.code || "")}</b></div>
    <button class="sec" style="width:100%;margin-top:10px" data-act="frInvite">🔗 Envoyer le lien</button>`;
}
function frInviteLink() { return `${location.origin}${location.pathname}#ami=${(FR.me && FR.me.code) || ""}`; }

// ---------- image à partager en story (PNG 1080 × 1920, résumé + records + logo) ----------
async function frStoryPNG(id) {
  const p = frPost(id), P = p && frPay(p.kind, p.payload); if (!P) return null; const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920; const g = cv.getContext("2d");
  const css = (n, fb) => { try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb; } catch (e) { return fb; } };
  const deep = css("--mus-hero", "") || "#303E5C", acc = css("--mus-pastel", "") || "#AFC0FF", font = "-apple-system, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif";
  const grd = g.createLinearGradient(0, 0, 0, 1920); grd.addColorStop(0, deep); grd.addColorStop(1, "#11141c"); g.fillStyle = grd; g.fillRect(0, 0, 1080, 1920);
  try { const logo = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = "icons/icon-192.png"; }); g.save(); g.beginPath(); g.arc(150, 170, 60, 0, Math.PI * 2); g.clip(); g.drawImage(logo, 90, 110, 120, 120); g.restore(); } catch (e) {}
  g.fillStyle = "#fff"; g.font = `700 44px ${font}`; g.fillText("Muscu", 230, 186);
  const txt = (t, x, y, size, w, col, max) => { g.fillStyle = col || "#fff"; g.font = `${w || 600} ${size}px ${font}`; let s = String(t);
    if (max) while (s.length > 3 && g.measureText(s).width > max) s = s.slice(0, -2).trimEnd() + "…"; g.fillText(s, x, y); };
  const wid = (t, size, w) => { g.font = `${w || 600} ${size}px ${font}`; return g.measureText(String(t)).width; };
  const ex = (x, id) => frExApp(x, id) ? t(x) : String(x); // un exercice créé par la personne garde son nom, sans signe invisible dans l'image
  let y = 420;
  if (p.kind === "workout") {
    txt(t("Séance terminée 💪"), 90, y, 46, 500, acc); y += 110; txt(p.title, 90, y, 96, 800, null, 900); y += 70;
    txt(new Date(p.created).toLocaleDateString(typeof curLang === "function" ? curLang() : "fr-FR", { weekday: "long", day: "numeric", month: "long" }), 90, y, 40, 400, "rgba(255,255,255,.7)"); y += 130;
    const st = [["Durée", fmtDurH((P.dur || 0) * 60000)], [P.vol ? "Volume" : "Séries", P.vol ? P.vol.toLocaleString("fr-FR") + " kg" : String(P.sets || 0)], ["Records", `${(P.recs || []).length} 🏆`]];
    st.forEach((s, i) => { const x = 90 + i * 310; txt(t(s[0]), x, y, 36, 500, "rgba(255,255,255,.7)"); txt(t(s[1]), x, y + 70, 58, 800); }); y += 200;
    (P.recs || []).slice(0, 4).forEach(r => { const v = t(frRecVal(r)); g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(90, y - 62, 900, 96); txt(`🏆 ${ex(r.name, r.exId)}`, 120, y, 40, 600, null, 820 - wid(v, 40, 800) - 40); g.textAlign = "right"; txt(v, 960, y, 40, 800, acc); g.textAlign = "left"; y += 120; });
    y += 30; (P.ex || []).slice(0, 5).forEach(e => { const v = t(frSetTxt(e.best, e.mt)); txt(ex(e.name, e.id), 90, y, 38, 500, "rgba(255,255,255,.85)", 900 - wid(v, 38, 700) - 40); g.textAlign = "right"; txt(v, 990, y, 38, 700); g.textAlign = "left"; y += 70; });
  } else {
    txt(t("Nouveau record 🏆"), 90, y, 50, 500, acc); y += 140; txt(ex(P.name || p.title, P.exId), 90, y, 84, 800, null, 900); y += 170; txt(t(frRecVal(P)), 90, y, 130, 800, acc); y += 90;
    txt(t(frRecLabel(P) + (frPrevTxt(P) ? ` · avant ${frPrevTxt(P)}` : "")), 90, y, 42, 500, "rgba(255,255,255,.75)");
  }
  if (FR.me && FR.me.pseudo) txt(`@${FR.me.pseudo}`, 90, 1800, 44, 600, "rgba(255,255,255,.8)");
  return await new Promise(ok => cv.toBlob(ok, "image/png"));
}

// ---------- actions ----------
var FR_ACT2 = {
  frRetry: () => { FR.err = ""; FR._kick = false; render(); frSoon(0); },
  frHome: () => { S.tab = "profile"; S.frV = ""; render(); window.scrollTo(0, 0); },
  frGo: el => { frBlur(); S.frV = (el && el.dataset.v) || ""; S.frConfirm = null; if (S.frV === "add") { S.frSug = undefined; } if (S.frV === "set") S.frBl = undefined; if (S.tab !== "friends") { S.frFromTab = S.tab; S.tab = "friends"; } closeSheet(); render(); window.scrollTo(0, 0); },
  frGoAdd: () => FR_ACT2.frGo({ dataset: { v: frOn() ? "add" : "" } }),
  frFeedOpen: () => { closeSheet(); S.amisFrom = S.tab === "friends" ? "friends" : S.tab; ACT.tab({ dataset: { v: "amis" } }); window.scrollTo(0, 0); },
  frFeedF: el => { S.frFeedF = el.dataset.v; render(); },
  frEnable: () => {
    if (!frAvail()) { toast("Crée d'abord ton compte (Profil › Synchronisation)"); return; }
    frSetSave({ friendsOn: true, frSince: Date.now() }); FR.me = undefined; FR.loaded = false; FR.err = ""; FR._kick = false; FR.stamp = null; // si une désactivation attend internet, elle se finit d'abord (frFlush)
    S.tab = "friends"; S.frV = ""; render(); frSoon(0);
  },
  frSaveProfile: async el => {
    frBlur();
    const ps = ($("#frPs")?.value || "").trim().toLowerCase().replace(/^@/, ""), name = ($("#frName")?.value || "").trim(), city = ($("#frCity")?.value || "").trim();
    S.frSetup = { ps, name, city };
    if (!name) { toast("Écris ton prénom"); return; }
    if (!/^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$/.test(ps)) { toast("Pseudo : 3 à 20 caractères (lettres minuscules, chiffres, point, tiret bas)"); return; }
    if (!navigator.onLine) { toast("Il faut internet pour enregistrer ton profil (une seule fois)"); return; }
    el.disabled = true;
    try { FR.me = await frCall("fr_save_profile", { p_pseudo: ps, p_name: name, p_city: city }); S.frSetup = null; S.frPsOk = null; FR.err = ""; S.frV = ""; frCacheSave(); toast("Profil Amis prêt ✓"); frSoon(0); }
    catch (e) { const m = frErr(e); toast(m); if (/déjà pris/.test(m)) { S.frPsOk = false; S.frPsIdeas = []; const c = $("#frPsChk"); if (c) c.innerHTML = frPsTakenH(); frPsIdeas(ps); } }
    el.disabled = false; render();
  },
  frInvite: async () => {
    if (!FR.me) return; const link = frInviteLink(), txt = t("Ajoute-moi dans l'app Muscu (@{0}, code {1}) : {2}", FR.me.pseudo, FR.me.code, link);
    try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast("Lien copié ✓"); } }
    catch (e) { if (!e || e.name !== "AbortError") toast(`Ton code : ${FR.me.code}`); }
  },
  frQRShow: () => openSheet(frQRSheet),
  frAdd: async el => {
    frBlur(); const c = ($("#frCode")?.value || "").trim(); if (!c) return; if (!navigator.onLine) { toast("Il faut internet pour ajouter un ami avec son code"); return; }
    el.disabled = true;
    try { const r = await frCall("fr_add", { p_code: c }); if (!r) { toast("Code introuvable"); el.disabled = false; return; } S.frPrefill = ""; toast(r && r.status === "accepted" ? `${frVu(r)} est ton ami ✓` : `Demande envoyée à ${r && (r.name || r.pseudo) ? frVu(r) : "ton ami"}`); frSoon(0); }
    catch (e) { toast(/introuvable/.test(String(e.message)) ? "Code introuvable" : frErr(e)); }
    el.disabled = false; render();
  },
  frRequest: el => { const u = el.dataset.v; frQueue("fr_request", { p_user: u }, "req:" + u); (S.frRes || []).concat(S.frSug || []).forEach(p => { if (p.user_id === u) p.status = "sent"; }); toast(navigator.onLine ? "Demande envoyée" : "Demande en attente d'internet ⏳"); render(); },
  frAnswer: el => { const u = el.dataset.v, ok = !!el.dataset.ok; frQueue("fr_answer", { p_from: u, p_ok: ok }, "ans:" + u); const p = FR.people[u]; if (p) { if (ok) p.status = "friends"; else FR.list = FR.list.filter(x => x.user_id !== u); } frIndex(); toast(ok ? `${frVu(p)} est ton ami ✓` : "Demande refusée"); render(); },
  frUnfriend: el => { const u = el.dataset.v, p = FR.people[u];
    if (p && p.status === "friends" && S.frConfirm !== "rm" + u) { S.frConfirm = "rm" + u; renderSheet(); return; }
    frQueue("fr_unfriend", { p_user: u }, "rm:" + u); FR.list = FR.list.filter(x => x.user_id !== u); FR.feed = FR.feed.filter(x => x.owner !== u); delete FR.own[u]; frIndex(); frCacheSave();
    S.frConfirm = null; closeSheet(); if ((S.frV || "").endsWith(u)) S.frV = "list"; toast(p && p.status === "friends" ? "Retiré de tes amis" : "Demande annulée"); render(); },
  frBlock: el => { const u = el.dataset.v; if (S.frConfirm !== "bl" + u) { S.frConfirm = "bl" + u; renderSheet(); return; }
    frQueue("fr_block", { p_user: u }, "bl:" + u); FR.list = FR.list.filter(x => x.user_id !== u); FR.feed = FR.feed.filter(x => x.owner !== u); delete FR.own[u]; frIndex(); frCacheSave();
    S.frConfirm = null; S.frBl = undefined; closeSheet(); S.frV = ""; toast("Bloqué"); render(); },
  frUnblock: el => { const u = el.dataset.v; frQueue("fr_unblock", { p_user: u }, "bl:" + u); S.frBl = (S.frBl || []).filter(b => b.user_id !== u); toast("Débloqué"); render(); },
  frReport: el => { const id = el.dataset.v, u = el.dataset.u, k = "rep" + (id || u);
    if (S.frConfirm !== k) { S.frConfirm = k; renderSheet(); return; }
    frQueue("fr_report", { p_user: u || null, p_share: id || null, p_comment: null, p_reason: id ? "publication" : "profil" }, "rep:" + (id || u)); S.frConfirm = null; closeSheet(); toast("Merci, c'est signalé. On regarde."); },
  frUser: el => { const u = el.dataset.v; if (u === frMeId()) { FR_ACT2.frGo({ dataset: { v: "" } }); return; } if (!FR.people[u]) { toast("Ce profil n'est visible que par ses amis"); return; }
    S.frUserFrom = S.tab === "friends" ? { tab: "friends", v: S.frV || "" } : { tab: S.tab }; S.frSec = "sport"; FR_ACT2.frGo({ dataset: { v: "u:" + u } }); },
  frUserBack: () => { const f = S.frUserFrom || { tab: "friends", v: "" }; S.frUserFrom = null; if (f.tab === "friends") { S.frV = f.v; render(); } else ACT.tab({ dataset: { v: f.tab } }); window.scrollTo(0, 0); },
  frModOpen: el => { const k = el.dataset.k; S.frMod = S.frMod === k ? null : k; S.frModDone = null; S.frConfirm = null; frModRe(); },
  frModNo: () => { const sh = S.frModDone && S.frModDone[0] === "s"; S.frMod = null; S.frModDone = null; S.frModO = null; S.frConfirm = null; if (sh && S.sheet) closeSheet(); else frModRe(); render(); },
  frModRep: el => { const k = el.dataset.k, u = el.dataset.u || null, s = el.dataset.s || null, c = el.dataset.c || null;
    if (S.frConfirm !== "mrep" + k) { S.frConfirm = "mrep" + k; frModRe(); return; }
    frQueue("fr_report", { p_user: c || s ? null : u, p_share: c ? null : s, p_comment: c, p_reason: c ? "commentaire" : s ? "publication" : "profil" }, "rep:" + (c || s || u));
    if (c || s) frHidAdd(c || s); frIndex(); frCacheSave();
    S.frModO = { k, u, name: el.dataset.n || "", share: s, comment: c }; S.frMod = k; S.frModDone = k; S.frConfirm = null; frModRe(); },
  frModBl: el => { const k = el.dataset.k, u = el.dataset.u; if (!u) return;
    if (S.frConfirm !== "mbl" + k) { S.frConfirm = "mbl" + k; frModRe(); return; }
    frQueue("fr_block", { p_user: u }, "bl:" + u); FR.list = (FR.list || []).filter(x => x.user_id !== u); FR.feed = (FR.feed || []).filter(x => x.owner !== u); delete FR.own[u];
    Object.keys(FR.threads || {}).forEach(t => { if (Array.isArray(FR.threads[t])) FR.threads[t] = FR.threads[t].filter(x => x.user_id !== u); }); frIndex(); frCacheSave();
    const sh = k[0] === "s"; S.frMod = null; S.frModDone = null; S.frModO = null; S.frConfirm = null; S.frBl = undefined; toast("Bloqué");
    if (sh && S.sheet) closeSheet(); else frModRe(); render(); },
  frUserMenu: el => { S.frMenuU = el.dataset.v; S.frConfirm = null; openSheet(frUserMenuSheet); },
  frSec: el => { S.frSec = el.dataset.v; render(); },
  frNudge: el => { const u = el.dataset.v; if (!frNudge(u)) { toast("Déjà relancé aujourd'hui"); return; } toast(`${frVu(FR.people[u])} va recevoir : « ${frVu(FR.me)} te motive : on y retourne ? 💪 »`); render(); },
  frMoreEx: el => { S.frExOpen = S.frExOpen === el.dataset.v ? null : el.dataset.v; render(); if (S.sheet) renderSheet(); },
  // réagir : une réaction par personne et par publication, qu'on peut changer (re-taper la même = la retirer)
  frReact: el => {
    const id = el.dataset.v, e = el.dataset.e, s = frFind(id); if (!s) return; const cur = s.my_reaction || null, next = cur === e ? null : e;
    const upd = x => { x.reactions = Object.assign({}, x.reactions || {}); if (cur) { x.reactions[cur] = Math.max(0, (x.reactions[cur] || 1) - 1); if (!x.reactions[cur]) delete x.reactions[cur]; } if (next) x.reactions[next] = (x.reactions[next] || 0) + 1; x.my_reaction = next; };
    frTouch(id, upd); frQueue("fr_react", { p_share: id, p_emoji: next }, "react:" + id, false); frCacheSave();
    if (el.dataset.close) closeSheet(); render(); if (S.sheet) renderSheet();
  },
  frPick: el => { S.frPk = el.dataset.v; openSheet(frPickSheet); },
  frComments: el => { const id = el.dataset.v; S.frTh = id; S.frReply = null; if (FR.threads[id] === undefined) frLoadThread(id); openSheet(frThreadSheet); },
  frReply: el => { S.frReply = el.dataset.v; S.frReplyN = el.dataset.n; renderSheet(); const t = $("#frCom"); if (t) t.focus(); },
  frReplyX: () => { S.frReply = null; renderSheet(); },
  frEmoIns: el => { const t = $("#frCom"); if (t) { t.value += el.dataset.e; (S.frDraft = S.frDraft || {})[S.frTh] = t.value; t.focus(); } },
  frSend: () => {
    const t = $("#frCom"), body = (t && t.value || "").trim(), id = S.frTh; if (!body || !id) return;
    const cid = frRandUuid(); frQueue("fr_comment", { p_id: cid, p_share: id, p_parent: S.frReply || null, p_body: body.slice(0, 500) }, "com:" + cid, true);
    frTouch(id, x => { x.comments = (+x.comments || 0) + 1; }); S.frReply = null; if (S.frDraft) delete S.frDraft[id]; if (t) { t.value = ""; t.blur(); } renderSheet(); render();
  },
  frUncom: el => { const cid = el.dataset.v, id = S.frTh; const q = frLS.get(FR_OUT, []), pend = q.find(o => o.fn === "fr_comment" && o.args.p_id === cid);
    if (pend) frLS.set(FR_OUT, q.filter(o => o !== pend && o.i !== pend.i)); else frQueue("fr_uncomment", { p_id: cid }, "uncom:" + cid);
    const n = (FR.threads[id] || []).filter(c => c.id === cid || c.parent_id === cid).length || 1; if (FR.threads[id]) FR.threads[id] = FR.threads[id].filter(c => c.id !== cid && c.parent_id !== cid);
    frTouch(id, x => { x.comments = Math.max(0, (+x.comments || 0) - n); }); renderSheet(); render(); },
  frCReact: el => { const cid = el.dataset.v, c = (FR.threads[S.frTh] || []).find(x => x.id === cid); if (!c) return; const on = !!c.my_reaction;
    c.reactions = Object.assign({}, c.reactions || {}); if (on) { c.reactions["❤️"] = Math.max(0, (c.reactions["❤️"] || 1) - 1); c.my_reaction = null; } else { c.reactions["❤️"] = (c.reactions["❤️"] || 0) + 1; c.my_reaction = "❤️"; }
    frQueue("fr_comment_react", { p_comment: cid, p_emoji: on ? null : "❤️" }, "creact:" + cid, false); renderSheet(); },
  frMenu: el => { S.frMenu = el.dataset.v; S.frConfirm = null; openSheet(frMenuSheet); },
  frVis: el => { frPostVis(S.frMenu, el.dataset.v); toast(el.dataset.v === "me" ? "🔒 Visible par toi seul" : "👥 Visible par tes amis"); renderSheet(); render(); },
  frDelPost: el => { const id = el.dataset.v; if (S.frConfirm !== "del" + id) { S.frConfirm = "del" + id; renderSheet(); return; } frPostDel(id); S.frConfirm = null; closeSheet(); toast("Publication supprimée"); render(); },
  frStory: async el => {
    try { const b = await frStoryPNG(el.dataset.v); if (!b) return; const f = new File([b], "seance-muscu.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); toast("Image enregistrée"); } }
    catch (e) { if (!e || e.name !== "AbortError") toast("Impossible de créer l'image"); }
  },
  frCopy: async el => { let s = frFind(el.dataset.v); if (!s) return;
    if (s.cut && navigator.onLine && !s.mine) { await frLoadShares(s.owner); s = frFind(el.dataset.v) || s; } // très grosse publication : son contenu est lu maintenant
    if (s.cut) { toast(FR_CUT); return; }
    if (s.kind === "diet" && Store.get("mealplan", null) && S.frConfirm !== "copy" + s.id) { S.frConfirm = "copy" + s.id; render(); if (S.sheet) renderSheet(); return; }
    S.frConfirm = null; toast(frApply(s)); if (S.sheet === frMenuSheet) closeSheet(); render(); },
  frBravo: el => { S.frB = { wid: el.dataset.v, vis: frDefVis(), photos: [] }; openSheet(frBravoSheet); },
  frBravoPhX: el => { if (S.frB) S.frB.photos.splice(+(el && el.dataset.v) || 0, 1); renderSheet(); },
  frBravoPub: () => { const B = S.frB; if (!B) return; const p = frPublish("workout", B.wid, { vis: B.vis, photos: B.photos || [] }); S.frB = null; closeSheet();
    toast(!p ? "Rien à partager" : B.vis === "me" ? "Gardée dans ton profil 🔒" : navigator.onLine ? "Publiée ✓" : "En attente d'internet ⏳ : elle partira toute seule"); render(); },
  frBravoLater: () => { S.frB = null; closeSheet(); },
  frSkipLast: el => { const L = (frSet().frSkip || []).concat(el.dataset.v).slice(-20); frSetSave({ frSkip: L }); render(); },
  frDefVis: el => { frSetSave({ frVis: el.dataset.v === "me" ? "me" : "friends" }); render(); },
  frSetSw: el => { frBlur(); const k = el.dataset.k; frSetSave({ [k]: !!el.checked }); if (k === "frRecAuto") FR._recSig = null; if (k === "frRecAuto" && el.checked && !frSet().frSince) frSetSave({ frSince: Date.now() }); frSoon(); },
  frBoard: el => { frBlur(); if (typeof cmBoardSet === "function") cmBoardSet(!!el.checked); render(); frSoon(0); },
  frPref: el => { frBlur(); const k = el.dataset.k, pr = Object.assign({}, (FR.me && FR.me.prefs) || {}); pr[k] = !!el.checked; if (k === "nudge") pr.n_nudge = !!el.checked;
    if (FR.me) FR.me.prefs = pr; frQueue("fr_set_prefs", { p_prefs: pr }, "prefs", true); frCacheSave(); render(); },
  frContactsOn: () => { if (!FR_CONTACTS_OPEN) return; S.frPhone = true; render(); },
  frContactsGo: async el => {
    if (!FR_CONTACTS_OPEN) return;
    frBlur();
    const mine = frPhoneNorm($("#frTel")?.value); if (!mine) { toast("Écris ton numéro (ex. 06 12 34 56 78)"); return; }
    if (!navigator.onLine) { toast("Il faut internet pour activer tes contacts"); return; }
    try {
      const cs = await navigator.contacts.select(["tel"], { multiple: true }); el.disabled = true;
      const nums = [...new Set(cs.flatMap(c => c.tel || []).map(frPhoneNorm).filter(Boolean))].slice(0, 5000);
      const hs = await Promise.all(nums.map(frPhoneHash)); await frCall("fr_contacts_set", { p_me: await frPhoneHash(mine), p_hashes: hs });
      frSetSave({ frContacts: true }); S.frPhone = false; S.frSug = undefined; toast(`Contacts activés ✓ (${nums.length})`);
    } catch (e) { if (e && e.name !== "AbortError" && e.name !== "InvalidStateError") toast(frErr(e)); }
    el.disabled = false; render();
  },
  frContactsOff: async () => { try { await frCall("fr_contacts_off"); frSetSave({ frContacts: false }); S.frSug = undefined; toast("Contacts désactivés"); } catch (e) { toast(frErr(e)); } render(); },
  // Désactiver Amis : mon profil et tout ce que j'ai envoyé partent du serveur ; mes publications restent dans l'app, en « Moi seul »
  frDisable: async () => {
    if (S.frConfirm !== "off") { S.frConfirm = "off"; render(); return; } S.frConfirm = null;
    const mine = frPosts(), ph = mine.filter(p => p.photo && p.photo.path).flatMap(p => [p.photo.path].concat((p.more || []).map(m => m.path).filter(Boolean))); // photos retirées du serveur avec le reste (au retour d'internet si besoin)
    frPostsHome();
    frLS.set(FR_OUT, frLS.get(FR_OUT, []).filter(x => !frMine(x))); frLS.del("muscu_fr_cache"); if (typeof cmForgetMine === "function") cmForgetMine(); // seulement ce compte : les autres comptes du téléphone gardent leurs envois en attente
    frSetSave({ friendsOn: false, frLeave: true, frLeavePh: [...new Set((frSet().frLeavePh || []).concat(ph))] });
    Object.assign(FR, { me: undefined, list: [], feed: [], inbox: [], shares: {}, people: {}, own: {}, threads: {}, loaded: false, err: "" });
    S.tab = "profile"; S.frV = ""; toast("Amis désactivé : ton profil et tes publications sont retirés de chez tes amis"); render(); frFlush();
  }
};
async function frLoadThread(id) {
  if (!navigator.onLine || !frOn()) return;
  try { FR.threads[id] = (await frCall("fr_thread", { p_share: id })) || []; } catch (e) { if (!e.net) FR.threads[id] = []; }
  if (S.sheet === frThreadSheet && S.frTh === id && !(typeof isEditing === "function" && isEditing())) renderSheet();
}
async function frAfterFlush() { if (S.sheet === frThreadSheet && S.frTh) await frLoadThread(S.frTh); }
Object.assign(ACT, FR_ACT2, {
  // lot 1 et bloc 2 (accueil.js) : mêmes noms
  frOpenUser: el => FR_ACT2.frUser(el), // ancien nom frOpen : déjà pris par la fin de séance (« Ce qu'il restait »)
  frBack: () => FR_ACT2.frGo({ dataset: { v: "" } }),
  amisOpen: () => FR_ACT2.frFeedOpen()
});

// champs : recherche (pendant la frappe), pseudo libre ?, photo, « Visible par »
var frQT = null, frPsT = null;
document.addEventListener("input", ev => {
  const el = ev.target; if (!el) return;
  if (el.id === "frCom" && S.frTh) { (S.frDraft = S.frDraft || {})[S.frTh] = el.value; return; } // brouillon gardé si la feuille se redessine
  if (el.id === "frQ") { S.frQ = el.value; S.frRes = null; clearTimeout(frQT); const q = el.value.replace(/^@/, "").trim(); const box = $("#frRes"); if (box) box.innerHTML = frResH(null, el.value);
    if (q.length >= 3 && navigator.onLine) frQT = setTimeout(async () => { try { const r = await frCall("fr_search", { p_q: q }); if (S.frQ !== el.value) return; S.frRes = r || []; } catch (e) { S.frRes = []; if (!e.net) toast(frErr(e)); } const b = $("#frRes"); if (b) b.innerHTML = frResH(S.frRes, S.frQ); }, 300); }
  if (el.id === "frPs") { const ps = el.value.trim().toLowerCase().replace(/^@/, ""); clearTimeout(frPsT); S.frPsOk = null; const c = $("#frPsChk"); if (c) c.innerHTML = "";
    if (/^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$/.test(ps) && navigator.onLine) frPsT = setTimeout(async () => { let ok = null; try { ok = await frCall("fr_pseudo_free", { p_pseudo: ps }); } catch (e) {}
      if (frPsNow() !== ps) return; S.frPsOk = ok; // réponse en retard : la case a changé entre-temps
      S.frPsIdeas = []; const c2 = $("#frPsChk"); if (c2 && S.frPsOk != null) c2.innerHTML = S.frPsOk ? `<span class="xs fr-ok">✓ @${esc(frMot(ps))} est libre</span>` : frPsTakenH();
      if (S.frPsOk === false) frPsIdeas(ps); }, 400); }
});
document.addEventListener("change", async ev => {
  const el = ev.target; if (!el || !el.dataset) return;
  if (el.dataset.frsel === "bravoVis" && S.frB) { S.frB.vis = el.value; frBlur(); return; }
  if (el.dataset.frfile) { const f = el.files && el.files[0]; el.value = ""; frBlur(); if (!f) return;
    try { const d = await frCompress(f);
      if (el.dataset.frfile === "bravo" && S.frB) { S.frB.photos = (S.frB.photos || []).concat([d]).slice(0, 3); renderSheet(); }
      if (el.dataset.frfile === "postmore" && S.frMenu) { const p = frPost(S.frMenu); if (p && p.photo && (p.more || []).length < 2) { const k = `${p.id}-${(p.more || []).length + 2}`; frPhSet(k, d);
        p.more = (p.more || []).concat([{ path: `${frMeId()}/${k}.jpg`, local: true, k }]); frPostPut(p); toast("Photo ajoutée"); renderSheet(); render(); } }
      if (el.dataset.frfile === "post" && S.frMenu) { const p = frPost(S.frMenu); if (p) { frPhSet(p.id, d); p.photo = { path: `${frMeId()}/${p.id}.jpg`, local: true }; frPostPut(p); toast("Photo ajoutée"); renderSheet(); render(); } }
    } catch (e) { toast("Cette photo ne peut pas être lue"); } }
});

// ---------- points d'accroche (sans toucher aux fichiers des autres) ----------
// fin de séance : la feuille « Bravo » (maquette 1) quand Amis est actif ; sur l'app iPhone la séance est native → « Partager ta dernière séance » dans Mon profil
(function () {
  const f0 = ACT.finishW; if (typeof f0 !== "function") return;
  ACT.finishW = function () {
    const lw = liveWorkout(), id = lw && lw._id, r = f0.apply(this, arguments);
    try { if (id && frOn()) frAutoRecords(); } catch (e) {} // le record est dans mon profil dès la fin de la séance
    try { if (id && frOn() && FR.me && !window.MUSCU_EXPO) { const w = Store.get(id); if (w && !w.live && (w.ex || []).some(e => workSets(e).length)) { S.frB = { wid: id, vis: frDefVis(), photo: null }; setTimeout(() => openSheet(frBravoSheet), 60); } } } catch (e) {}
    return r;
  };
})();
// « Partager » dans l'historique d'une séance, une recette, un repas, la diète, un programme
function frShareBtn(kind, ref) {
  if (!frOn() || !FR.me) return "";
  const p = frPostByRef(kind, ref);
  if (p) return `<div class="row between fr-share"><span class="xs">${frStateH(frPostState(p))}</span><button class="ghost small" data-act="frMenu" data-v="${p.id}">Gérer</button></div>`;
  return kind === "workout" ? `<button class="sec fr-share" style="width:100%" data-act="frBravo" data-v="${esc(String(ref))}">👥 Partager avec mes amis</button>`
    : `<button class="sec fr-share" style="width:100%" data-act="frShare" data-k="${kind}" data-v="${esc(String(ref))}">👥 Partager avec mes amis</button>`;
}
ACT.frShare = el => { const p = frPublish(el.dataset.k, el.dataset.v); toast(!p ? "Rien à partager ici" : p.vis === "me" ? "Ajouté à ton profil 🔒" : navigator.onLine ? "Partagé avec tes amis ✓" : "En attente d'internet ⏳"); render(); if (S.sheet) renderSheet(); };
(function frHooks() {
  const wrap = (f, kind) => id => { const inner = f(id); return typeof inner === "function" ? () => { const h = inner(); return h ? h + frShareBtn(kind, id) : h; } : inner; };
  if (typeof histSheet === "function") histSheet = wrap(histSheet, "workout");
  if (typeof recipePortionSheet === "function") recipePortionSheet = wrap(recipePortionSheet, "recipe");
  if (typeof editEntrySheet === "function") editEntrySheet = wrap(editEntrySheet, "meal");
  if (typeof mealPlanHTML === "function") { const f = mealPlanHTML; mealPlanHTML = () => f() + (Store.get("mealplan", null)?.days?.length ? frShareBtn("diet", "plan") : ""); }
  if (typeof progFicheHTML === "function") { const f = progFicheHTML; progFicheHTML = id => f(id) + (/^cat:/.test(id) ? "" : frShareBtn("program", id)); }
  // la Communauté (onglet « amis ») a sa propre carte foncée : la couleur du thème ne disparaît jamais
  if (typeof dsAfter === "function") { const d0 = dsAfter; dsAfter = function () { const r = d0.apply(this, arguments); try { if (S.tab === "amis" && typeof DS !== "undefined" && DS.on) { const h = document.querySelector("#app .fr-hero"); if (h) h.classList.add("ds-hero"); } } catch (e) {} return r; }; }
})();
// lien d'invitation (…/muscu/#ami=CODE ou QR code) : ouvre « Ajouter des amis » avec le code prêt
(function frHash() {
  const m = (location.hash || "").match(/ami=([A-Za-z0-9_-]{3,24})/); if (!m) return;
  S.frPrefill = m[1].toUpperCase(); history.replaceState(null, "", location.pathname + location.search);
  setTimeout(() => frGate(() => { if (frOn()) { S.tab = "friends"; S.frV = "add"; render(); } else toast("Active Amis dans Profil pour ajouter ton ami"); }), 500);
})();
