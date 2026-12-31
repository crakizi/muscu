// ===================== MOT DE PASSE OUBLIÉ, SUPPRIMER MON COMPTE (24/12, app en ligne ; l'app iPhone montre la même page) =====================
//  · Mot de passe oublié : le système de comptes envoie l'e-mail ; son lien rouvre l'app (#access_token=…&type=recovery) sur « Nouveau mot de
//    passe ». Même message que l'adresse existe ou non. Les jetons sont retirés de l'adresse de la page tout de suite et gardés en mémoire.
//  · Supprimer mon compte : ce qui part, sauvegarde proposée, puis mot de passe redemandé (deux temps). La suppression en ligne passe par la
//    fonction supprimer_mon_compte (dev/supprimer-compte.sql) : tant qu'elle n'est pas installée, l'app dit « pas encore disponible » et rien
//    ne change. Les données de l'appareil restent par défaut : elles deviennent des notes sans compte (comptes.js).
// Test : dev/testmoncompte.py.
const MC = {
  rec: null, // lien de l'e-mail : { access, refresh, exp, id, mail }
  bad: false, // lien expiré ou déjà utilisé
  async call(path, method, body, token) {
    const c = CFG(), r = await fetch(c.url + path, { method, headers: Object.assign({ apikey: c.anon, "Content-Type": "application/json" }, token ? { Authorization: "Bearer " + token } : {}), ...(body ? { body: JSON.stringify(body) } : {}) });
    return { ok: r.ok, status: r.status, j: (await r.json().catch(() => null)) || {} };
  },
  // lit et retire de l'adresse ce que le lien de l'e-mail a ajouté
  hash() {
    const h = new URLSearchParams(location.hash.replace(/^#/, "")), rec = h.get("type") === "recovery" && h.get("access_token"), err = h.get("error_code") || h.get("error"); if (!rec && !err) return null;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    return rec ? { access: rec, refresh: h.get("refresh_token") || "", exp: Date.now() + (+h.get("expires_in") || 3600) * 1000 } : { err };
  },
  async boot() {
    if (PHONE.host) { this.hash(); return; } // grand écran : c'est l'app dans le cadre qui s'en occupe
    const h = this.hash(); if (!h) return; this.bad = !!h.err;
    if (!h.err) try { const r = await this.call("/auth/v1/user", "GET", null, h.access); if (r.ok && r.j.id) this.rec = Object.assign(h, { id: r.j.id, mail: r.j.email || "" }); else this.bad = true; } catch (e) { toast("Pas de connexion : rouvre le lien de l'e-mail avec internet"); return; }
    S.mc = {}; openSheet(this.rec ? this.newSheet : this.askSheet);
  },
  // Amis : les photos publiées partent d'abord (le serveur refuse de supprimer un compte qui en possède encore, et effacer le compte ne les efface pas).
  // Vrai = il n'en reste aucune (ou le dossier n'existe pas sur le serveur). S.mc.ph : il y en avait, à dire si la suite échoue. Quand Amis est dans l'app (frForget existe), ou quand le serveur dit qu'il en reste (essai refermé) ; sinon, la suppression reste celle d'avant.
  async photos(id, token) {
    for (let n = 0; n < 5; n++) {
      const l = await this.call("/storage/v1/object/list/fr-photos", "POST", { prefix: id, limit: 1000, offset: 0 }, token);
      if (!l.ok) return l.status === 404 || String(l.j.statusCode) === "404";
      const f = (Array.isArray(l.j) ? l.j : []).filter(x => x && x.name).map(x => `${id}/${x.name}`); if (!f.length) return true;
      if (!(await this.call("/storage/v1/object/fr-photos", "DELETE", { prefixes: f }, token)).ok) return false;
      if (S.mc) S.mc.ph = true;
    }
    return false;
  },
  // Profil : sous la connexion, et sous « Se déconnecter »
  forgotHTML() { return `<button class="linkbtn sm" style="padding:12px 0;min-height:44px" data-act="${this.rec ? "mcOpen" : "mcForgot"}">${this.rec ? "Choisir mon nouveau mot de passe" : "Mot de passe oublié ?"}</button>`; },
  delHTML() { return `<button class="linkbtn" style="padding:12px 0 0;min-height:44px;font-size:13px;font-weight:400;color:var(--mut)" data-act="mcDel">Supprimer mon compte…</button>`; },
  err(m) { return m ? `<p class="sm" role="alert" style="color:var(--red);margin:8px 0 0">${esc(m)}</p>` : ""; },
  // 1) demander le lien
  askSheet() {
    const m = S.mc || (S.mc = {});
    if (m.sent) return `<div><h2 style="margin:0 0 4px">Regarde tes e-mails</h2><p class="sm">Si un compte existe avec cette adresse, un e-mail vient de partir. Ouvre son lien pour choisir un nouveau mot de passe.</p>
      <p class="xs mut">Rien reçu après quelques minutes ? Regarde dans les indésirables et vérifie l'adresse.</p><button style="width:100%;margin-top:8px" data-act="closeSheet">OK</button></div>`;
    return `<div><h2 style="margin:0 0 4px">${MC.bad ? "Ce lien ne marche plus" : "Mot de passe oublié"}</h2><p class="xs mut" style="margin:0 0 8px">${MC.bad ? "Il a expiré ou il a déjà servi. Demande un nouveau lien." : "Tu vas recevoir un e-mail avec un lien pour en choisir un nouveau."}</p>
      <label for="mcMail">E-mail</label><input id="mcMail" type="email" autocomplete="username" inputmode="email" data-mc="mail" value="${esc(m.mail || "")}">${MC.err(m.err)}
      <button style="width:100%;margin-top:12px" data-act="mcSend" ${m.busy ? "disabled" : ""}>${m.busy ? "Envoi…" : "Recevoir le lien"}</button><button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">Annuler</button></div>`;
  },
  // 2) choisir le nouveau, après avoir ouvert le lien
  newSheet() {
    const m = S.mc || (S.mc = {}), R = MC.rec; if (!R) return MC.askSheet();
    return `<div><h2 style="margin:0 0 4px">Nouveau mot de passe</h2><p class="xs mut" style="margin:0 0 8px">Pour le compte <b>${esc(R.mail)}</b>.</p><input type="hidden" autocomplete="username" value="${esc(R.mail)}">
      <label for="mcPw">Mot de passe (8 caractères au moins)</label><input id="mcPw" type="${m.show ? "text" : "password"}" autocomplete="new-password" data-mc="pw" value="${esc(m.pw || "")}">
      <button class="linkbtn xs" style="padding:12px 0" data-act="mcShow">${m.show ? "Cacher" : "Afficher"} le mot de passe</button>${MC.err(m.err)}
      <button style="width:100%;margin-top:4px" data-act="mcSave" ${m.busy ? "disabled" : ""}>${m.busy ? "Un instant…" : "Enregistrer"}</button></div>`;
  },
  // 3) supprimer : d'abord ce qui part, puis le mot de passe
  delSheet() {
    const m = S.mc || (S.mc = {}), mail = (Sync.sess() || {}).user?.email || "";
    if (m.off) return `<div><h2 style="margin:0 0 4px">Pas encore disponible</h2><p class="sm">La suppression du compte n'est pas encore ouverte. Rien n'a été effacé, ton compte ne change pas.</p><button style="width:100%;margin-top:8px" data-act="closeSheet">OK</button></div>`;
    if (m.step === 2) return `<div><h2 style="margin:0 0 4px">Supprimer pour toujours ?</h2><p class="sm" style="margin:0 0 8px">Le compte <b>${esc(mail)}</b> et ses données en ligne seront effacés. ${m.wipe ? "Celles de cet appareil aussi." : "Celles de cet appareil restent."} Personne ne pourra revenir en arrière.</p>
      <label for="mcPw">Ton mot de passe, pour confirmer</label><input id="mcPw" type="password" autocomplete="current-password" data-mc="pw" value="${esc(m.pw || "")}">${MC.err(m.err)}
      <button style="width:100%;margin-top:12px;background:var(--red);color:#fff" data-act="mcDelOk" ${m.busy ? "disabled" : ""}>${m.busy ? "Suppression…" : "Supprimer mon compte"}</button><button class="sec" style="width:100%;margin-top:8px" data-act="closeSheet">Annuler</button></div>`;
    return `<div><h2 style="margin:0 0 4px">Supprimer mon compte</h2><p class="sm" style="margin:0 0 8px">Seront effacés en ligne, pour toujours : ton compte et tout ce qu'il contient (${esc(donCount(Object.keys(Store.docs).filter(k => Store.docs[k])) || "rien pour l'instant")})${typeof frSet === "function" && frSet().friendsOn ? ", et ce que tu as publié pour tes amis, photos comprises" : ""}, donc aussi sur tes autres appareils.</p>
      <button class="sec" style="width:100%" data-act="donSave">Sauvegarder mes données d'abord</button>
      <label class="row" style="gap:10px;margin:12px 0;align-items:center;min-height:44px"><input type="checkbox" data-mc="keep" ${m.wipe ? "" : "checked"} style="width:22px;height:22px;flex:none"><span class="sm">Garder mes données sur cet appareil</span></label>
      <button style="width:100%" data-act="mcDelNext" ${m.busy ? "disabled" : ""}>${m.busy ? "Un instant…" : "Continuer"}</button><button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">Annuler</button></div>`;
  },
  // l'espace du compte supprimé : gardé comme notes sans compte, ou effacé de l'appareil si la personne l'a demandé
  async local(wipe) {
    if (typeof frForget === "function") try { await frForget(wipe); } catch (e) {} // Amis : photos en attente, file, mémoire de ce compte
    Store.leaving = true; const k = Store.keys, ids = Object.keys(Store.docs);
    if (wipe) {
      const cx = Object.keys((Store.get("program", {}) || {}).customEx || {}); Store.closed = true; k.forEach(x => localStorage.removeItem(x)); ids.forEach(mfDrop); await svnOublie(ids.filter(x => x.startsWith("w-"))); // même celles des séances déjà supprimées
      try { await diMoiOublie(); } catch (e) {} // les photos de ses recettes
      try { await phLoad(); for (const p of PH.list.slice()) await phDel(p.id); for (const id of cx) await exMediaSet(id, null); } catch (e) {}
      const a = ACC.anon(); if (LS_raw(ACC.keys(a.s)[1]) === null) LS.set(ACC.keys(a.s)[1], { upd: {}, dirty: {}, lastPull: null }); LS.set(ACC.CUR, { s: a.s });
    } else { // tout sera à envoyer si la personne crée un autre compte
      const now = Date.now(); ids.forEach(d => { if (Store.docs[d] === null || d === "accord") delete Store.docs[d]; }); Store.meta = { upd: Object.fromEntries(Object.keys(Store.docs).map(d => [d, now])), dirty: Object.fromEntries(Object.keys(Store.docs).map(d => [d, true])), lastPull: null }; if (!Store.persist()) LS.set(k[1], { upd: {}, dirty: {}, lastPull: null }); /* appareil plein : le suivi court suffit */ LS.set(ACC.CUR, { s: Store.sfx });
    }
    LS.set("sp_pending", null); Sync.setSess(null);
  }
};
const MC_ACT = {
  mcForgot: () => { MC.bad = false; S.mc = { mail: (($("#auEmail") || {}).value || Store.meta.mail || "").trim() }; openSheet(MC.askSheet); },
  mcSend: async () => {
    const m = S.mc, mail = String(m.mail || "").trim(); if (m.busy) return; m.err = "";
    if (!/^\S+@\S+\.\S+$/.test(mail)) m.err = "Écris ton adresse e-mail."; else if (!navigator.onLine) m.err = "Pas de connexion internet."; if (m.err) return renderSheet();
    m.busy = true; renderSheet();
    try { await MC.call("/auth/v1/recover?redirect_to=" + encodeURIComponent(MC.back()), "POST", { email: mail }); m.sent = true; MC.bad = false; } // réponse du serveur ignorée exprès : elle dirait si le compte existe
    catch (e) { m.err = "Pas de connexion internet."; }
    m.busy = false; if (S.sheet === MC.askSheet) renderSheet();
  },
  mcShow: () => { S.mc.show = !S.mc.show; renderSheet(); },
  mcOpen: () => { S.mc = {}; openSheet(MC.newSheet); },
  mcSave: async () => {
    const m = S.mc, R = MC.rec, pw = m.pw || ""; if (!R || m.busy) return; m.err = pw.length < 8 ? "Il faut 8 caractères au moins." : ""; if (m.err) return renderSheet();
    m.busy = true; renderSheet(); let r = null; try { r = await MC.call("/auth/v1/user", "PUT", { password: pw }, R.access); } catch (e) {}
    m.busy = false;
    if (!r) m.err = "Pas de connexion internet."; else if (r.status === 401 || r.status === 403) { MC.rec = null; MC.bad = true; S.mc = { mail: R.mail }; if (S.sheet) openSheet(MC.askSheet); return; }
    else if (!r.ok) m.err = r.j.error_code === "same_password" ? "C'est l'ancien mot de passe : choisis-en un autre." : r.j.error_code === "weak_password" ? "Trop facile à deviner : ajoute des lettres, des chiffres ou des signes." : "Ça n'a pas marché, réessaie.";
    if (m.err) return renderSheet();
    MC.rec = null; S.mc = null; closeSheet(); const ok = "Mot de passe changé. Dans l'app iPhone, connecte-toi avec le nouveau.";
    if (!ACC.enter({ access_token: R.access, refresh_token: R.refresh, expires_at: R.exp, user: { id: R.id, email: R.mail } }, ok)) { toast(ok); await Sync.run(true); render(); }
  },
  mcDel: () => { S.mc = {}; openSheet(MC.delSheet); },
  mcDelNext: async () => { // le serveur sait-il supprimer ? (cet appel ne supprime rien)
    const m = S.mc; if (m.busy) return; if (!navigator.onLine) { toast("Il faut internet pour supprimer ton compte"); return; } m.busy = true; renderSheet();
    try { const s = await Sync.token(), r = await MC.call("/rest/v1/rpc/supprimer_mon_compte", "POST", { confirmer: false }, s && s.access_token); if (r.ok) m.step = 2; else if (r.status === 404) m.off = true; else toast("Ça n'a pas marché, réessaie. Rien n'a été effacé."); } catch (e) { toast("Pas de connexion. Rien n'a été effacé."); }
    m.busy = false; if (S.sheet === MC.delSheet) renderSheet();
  },
  mcDelOk: async () => {
    const m = S.mc, s0 = Sync.sess(); if (m.busy || !s0) return; m.err = m.pw ? "" : "Écris ton mot de passe."; if (m.err) return renderSheet();
    m.busy = true; renderSheet(); let gone = false; if (typeof frPause === "function") await frPause(true);
    try {
      const a = await MC.call("/auth/v1/token?grant_type=password", "POST", { email: s0.user.email, password: m.pw });
      if (!a.ok || !a.j.access_token || a.j.user?.id !== Store.meta.own) m.err = a.status === 429 ? "Trop d'essais : attends un peu." : "Ce n'est pas le bon mot de passe.";
      else { // photos d'Amis : effacées d'abord ; si le stockage est en panne, on essaie quand même : le serveur refuse seulement s'il en reste (compte sans Amis : jamais bloqué)
        let phOk = typeof frForget !== "function" || await MC.photos(a.j.user.id, a.j.access_token).catch(() => false);
        const del = () => MC.call("/rest/v1/rpc/supprimer_mon_compte", "POST", { confirmer: true }, a.j.access_token);
        let r = await del();
        // page sans Amis (essai refermé) mais photos d'Amis restées sur le serveur : il refuse ; on les efface, puis on redemande une fois
        if (!r.ok && typeof frForget !== "function" && /photos à effacer/.test(JSON.stringify(r.j || ""))) { phOk = await MC.photos(a.j.user.id, a.j.access_token).catch(() => false); r = await del(); }
        gone = r.ok;
        if (!gone && !phOk) m.err = "Tes photos publiées n'ont pas pu être toutes effacées : ton compte n'est pas supprimé. Réessaie.";
        else if (!gone) m.err = m.ph ? "Ça n'a pas marché : ton compte existe toujours, mais tes photos publiées sont déjà effacées. Réessaie." : "Ça n'a pas marché, réessaie. Rien n'a été effacé."; }
    } catch (e) { m.err = "Connexion coupée : vérifie si ton compte existe encore avant de réessayer."; }
    m.busy = false; m.pw = ""; if (!gone) { if (typeof frPause === "function") frPause(false); return renderSheet(); }
    const wipe = !!m.wipe; await MC.local(wipe); ACC.restart(wipe ? "Compte supprimé, données de cet appareil effacées." : "Compte supprimé. Tes données restent sur cet appareil.");
  }
};
// ---------- L'ACCORD, UNE SEULE FOIS, À L'INSCRIPTION (décision du 24/12 : jamais de question au moment de la photo) ----------
//  · document « accord » { v, on, at } : synchronisé, donc valable sur tous les appareils du compte ; se change dans Profil ;
//  · un compte sans « oui » n'envoie rien à analyser (gemini() et les images de plats) ; sans compte, rien ne change ;
//  · la réponse attend dans muscu_accord tant que le compte n'est pas ouvert (page rouverte, e-mail à confirmer), puis va dans SON espace.
//  · le nom du service est dans la politique de confidentialité : ACCORD.url, à remplir avant d'ouvrir les inscriptions.
const ACCORD = {
  V: 1, KEY: "muscu_accord", url: "", NON: "L'analyse est coupée pour ton compte. Tu peux l'activer dans Réglages › Compte et données.",
  on() { return (Store.get("accord", null) || {}).on === true; },
  ok() { return !Store.meta.own || this.on(); },
  set(on, at) { Store.set("accord", { v: this.V, on: !!on, at: at || Date.now() }); },
  // après une synchro réussie : la réponse donnée à l'inscription, sauf si le compte en a une plus récente
  apply() {
    const w = LS.get(this.KEY, null), s = Sync.sess(); if (!w || !s || !ACC.mine() || String(s.user?.email || "").toLowerCase() !== w.mail) return;
    const a = Store.get("accord", null); LS.set(this.KEY, null); if (!a || !(a.at >= w.at)) this.set(w.on, w.at);
  },
  sheet() {
    const m = S.ac || (S.ac = {}), d = m.busy ? "disabled" : "";
    return `<div><h2 style="margin:0 0 6px">Tes données restent à toi</h2>
      <p class="sm" style="margin:0 0 8px">Pour calculer tes calories et te donner des conseils, l'app utilise ton profil, tes repas, tes photos de plats, tes séances, ton sommeil et ton humeur.</p>
      <p class="sm" style="margin:0 0 8px">Un service extérieur fait ces analyses pour nous. On ne lui donne ni ton nom ni ton e-mail.</p>
      <p class="xs mut" style="margin:0 0 12px">Tu peux changer d'avis dans Réglages › Compte et données.${ACCORD.url ? ` <a href="${esc(ACCORD.url)}" target="_blank" rel="noopener">Politique de confidentialité</a>` : ""}</p>
      <button style="width:100%" data-act="acYes" ${d}>${m.busy ? "Un instant…" : "J'accepte"}</button><button class="sec" style="width:100%;margin-top:8px" data-act="acNo" ${d}>Non merci, je note à la main</button></div>`;
  },
  async answer(on) {
    const m = S.ac || {}; if (m.busy) return;
    if (!m.mail) { this.set(on); closeSheet(); toast(on ? "Analyse activée" : "Analyse coupée"); return render(); } // depuis Profil
    m.busy = true; renderSheet(); LS.set(this.KEY, { mail: m.mail.toLowerCase(), on, at: Date.now() }); let msg = "Compte créé et connecté", ko = false;
    try { await Sync.auth("signup", m.mail, m.pw); } catch (e) { msg = e.message; ko = !e.wait; if (ko) LS.set(this.KEY, null); }
    S.ac = null; if (Store.leaving) return; closeSheet(); toast(msg); render(); const i = $("#auEmail"); if (ko && i) i.value = m.mail;
  },
  profilHTML() { const on = this.on(); return `<p class="sm" style="margin:12px 0 0">Analyse des repas et conseils : <b>${on ? "activée" : "coupée"}</b> <button class="linkbtn sm" style="padding:12px 6px;min-height:44px" data-act="${on ? "acOff" : "acAsk"}">${on ? "Couper" : "Activer"}</button></p>`; }
};
Object.assign(MC_ACT, {
  signup: () => { const mail = $("#auEmail").value.trim(), pw = $("#auPass").value; if (!/^\S+@\S+\.\S+$/.test(mail) || !pw) { toast("Écris ton e-mail et un mot de passe"); return; } S.ac = { mail, pw }; openSheet(ACCORD.sheet); },
  acAsk: () => { S.ac = {}; openSheet(ACCORD.sheet); },
  acYes: () => ACCORD.answer(true), acNo: () => ACCORD.answer(false),
  acOff: () => { ACCORD.set(false); toast("Analyse coupée"); render(); }
});
// adresse où revient le lien de l'e-mail : la page web de l'app (à autoriser dans le système de comptes)
MC.back = () => location.origin + location.pathname.replace(/index\.html$/, "");
document.addEventListener("input", ev => { const k = ev.target && ev.target.dataset && ev.target.dataset.mc; if (!k || !S.mc) return; if (k === "keep") S.mc.wipe = !ev.target.checked; else S.mc[k] = ev.target.value; });
Object.assign(ACC_ACT, MC_ACT);
setTimeout(() => MC.boot(), 0); // une fois toute l'app chargée
