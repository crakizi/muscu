// ===================== CHAQUE COMPTE A SES DONNÉES SUR L'APPAREIL (24/12, app en ligne seulement) =====================
// Avant : se déconnecter n'effaçait que la session ; la personne suivante voyait les données de la précédente et les recevait dans son compte.
// Maintenant l'appareil a des « espaces » : un par compte (le compte est écrit dans son suivi de synchro, meta.own) et un sans compte.
//  · un espace = deux clés : « muscu_v1 » + suffixe (documents) et « muscu_meta » + suffixe (suivi). Le suffixe est vide pour l'espace
//    d'origine : à la mise à jour, il devient celui du compte connecté SANS rien recopier (pas de place en plus, rien à perdre) ;
//  · on n'envoie que l'espace du compte connecté (ACC.mine, vérifié avant et après chaque réponse du serveur) ;
//  · changer de personne = changer d'espace, puis rouvrir la page (rien de l'autre ne reste en mémoire). Rien n'est jamais effacé ;
//  · première connexion sur un appareil qui n'a jamais eu de compte : l'espace sans compte devient celui du compte (comme avant) ;
//  · sinon, ce qui a été noté sans compte n'est ajouté qu'après un « oui » (ACC.sheet), par fusion : ce que le compte a déjà est gardé ;
//  · espace d'une ancienne version déconnectée (propriétaire inconnu : déjà synchronisé, sans meta.own) : reconnu tout seul si le compte
//    a la même séance ou la même journée ; sinon il reste à part, et Profil propose de le reprendre à la main.
// Même règle dans mobile/src/data/store.ts. Test : dev/testcomptes.py.
const ACC = {
  CUR: "muscu_cur", // { s } : espace ouvert (gardé quand la session expire : la personne ne perd pas ses données de vue)
  STOP: { stop: true }, // la session a changé pendant un échange : on arrête, sans message
  keys: s => ["muscu_v1" + s, "muscu_meta" + s],
  uid(sess) {
    if (!sess) return null; if (sess.user && sess.user.id) return sess.user.id;
    try { return JSON.parse(atob(sess.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub || null; } catch (e) { return null; }
  },
  slots() {
    const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("muscu_meta")) out.push(k.slice(10)); } } catch (e) {}
    if (!out.includes("")) out.push("");
    return out.sort().map(s => ({ s, meta: LS.get(this.keys(s)[1], {}) || {} }));
  },
  unknown: m => !m.own && !!(m.lastPull || "firstSync" in m), // déjà synchronisé par l'ancienne version, sans savoir pour qui
  anon(all = this.slots()) { const L = all.filter(x => !x.meta.own && !x.meta.into); return L.find(x => x.s === Store.sfx) || L[0] || /* celui qui est ouvert d'abord : après « Supprimer mon compte », il peut y en avoir deux */ { s: "@" + Date.now().toString(36), meta: {} }; },
  // espace de ce compte : le sien ; sinon celui sans compte si l'appareil n'a jamais eu de compte ; sinon un nouveau, vide
  forUid(uid, mail, fresh) {
    const all = this.slots(), an = this.anon(all); let x = all.find(y => y.meta.own === uid);
    if (!x) x = !this.unknown(an.meta) && !all.some(y => y.meta.own) ? an : { s: "@" + uid, meta: {} };
    const m = Object.assign({ upd: {}, dirty: {}, lastPull: null }, x.meta, { own: uid }, mail ? { mail } : {}, fresh ? { lastPull: null, firstSync: true } : {});
    if (JSON.stringify(m) !== JSON.stringify(x.meta)) LS.set(this.keys(x.s)[1], m);
    return x.s;
  },
  // espace à ouvrir au démarrage
  boot() {
    const sess = LS.get("muscu_sess", null), uid = this.uid(sess), cur = LS.get(this.CUR, null), mail = sess && sess.user && sess.user.email; let s;
    if (!cur && uid) { // 1re ouverture avec cette version, compte connecté : l'espace d'origine est le sien
      const m = LS.get("muscu_meta", {}) || {};
      if (!m.own && !LS.set("muscu_meta", Object.assign({ upd: {}, dirty: {}, lastPull: null }, m, { own: uid, mail }))) return ""; // stockage plein : réessayé à la prochaine ouverture
    }
    if (uid) s = this.forUid(uid, mail);
    else { const all = this.slots(), c = cur && all.find(x => x.s === cur.s && !x.meta.into); s = c ? c.s : this.anon(all).s; }
    if (LS_raw(this.keys(s)[1]) === null) LS.set(this.keys(s)[1], { upd: {}, dirty: {}, lastPull: null }); // un nouvel espace existe tout de suite : les autres onglets ouvrent le même
    if (!cur || cur.s !== s) LS.set(this.CUR, { s });
    return s;
  },
  // l'espace ouvert est-il bien celui de la session ? (un espace jamais utilisé par un compte est pris à la première connexion)
  mine() {
    const uid = this.uid(LS.get("muscu_sess", null)); if (!uid || Store.leaving) return false;
    if (!Store.meta.own && !this.unknown(Store.meta) && !this.slots().some(x => x.meta.own)) { Store.meta.own = uid; Store.persist(); }
    return Store.meta.own === uid;
  },
  // un autre onglet a changé de personne : cette page rouvre le bon espace
  follow() {
    if (Store.leaving) return; Store.fresh();
    const uid = this.uid(LS.get("muscu_sess", null)), cur = LS.get(this.CUR, null);
    if (uid ? !this.mine() : cur && cur.s !== Store.sfx) this.restart();
  },
  restart(msg) {
    Store.leaving = true; try { if (msg) sessionStorage.setItem("muscu_msg", msg); } catch (e) {}
    const w = navigator.serviceWorker;
    if (!navigator.onLine && !(w && w.controller)) { // sans internet et sans copie de l'app : la page ne se rouvrirait pas
      Store.closed = true; Store.listeners = []; Store.docs = {}; document.body.innerHTML = `<div style="font:17px -apple-system,system-ui;padding:80px 32px;text-align:center">${esc(msg || "")}<p>L'app se rouvrira dès que tu auras internet.</p></div>`;
      window.addEventListener("online", () => location.reload()); return;
    }
    location.reload();
  },
  // connexion réussie : ouvrir l'espace du compte. Renvoie true si la page se rouvre (autre espace que celui affiché)
  enter(sess, msg) {
    const uid = this.uid(sess); if (!uid) throw new Error("Connexion incomplète, réessaie.");
    Store.fresh(); const s = this.forUid(uid, sess.user && sess.user.email, true);
    if (s !== Store.sfx) Store.leaving = true; // la page ne touche plus à rien avant de se rouvrir
    LS.set(this.CUR, { s }); Sync.setSess(sess);
    if (s !== Store.sfx) { this.restart(msg || "Connecté, synchro en cours"); return true; }
    Store.fresh(); return false;
  },
  // ---------- ce qui a été noté sans compte ----------
  real(k, v) { // vraies notes seulement : pas les pas et le sommeil ajoutés par Santé, ni les réglages
    if (!v || /^(settings|accord|checkinSeen|stepLvlNo)$|^rest-old-/.test(k)) return false; if (!k.startsWith("d-")) return true;
    return Object.keys(v).some(x => !["steps", "sleep", "health"].includes(x) && v[x] && (typeof v[x] !== "object" || Object.keys(v[x]).length));
  },
  side() { // { s, meta, docs, ids } ou null
    if (!Store.meta.own) return null;
    for (const a of this.slots().filter(x => !x.meta.own && !x.meta.into)) { const docs = LS.get(this.keys(a.s)[0], {}) || {}, ids = Object.keys(docs).filter(k => this.real(k, docs[k])); if (ids.length) return Object.assign(a, { docs, ids }); }
    return null;
  },
  // le compte a-t-il déjà une séance ou une journée de cet espace ? (déjà envoyée par l'ancienne version, donc la sienne)
  proven(a) {
    return a.ids.some(k => { const m = Store.docs[k], v = a.docs[k]; if (!m || a.meta.dirty && a.meta.dirty[k]) return false;
      return k.startsWith("w-") ? !v.imp : k.startsWith("d-") && (v.entries || []).length > 0 && DON.stable(m) === DON.stable(v); });
  },
  // complète mine avec ce qui n'y est pas (listes : par id) ; ce qui est déjà dans le compte n'est jamais remplacé
  fill(mine, add) {
    if (Array.isArray(mine) && Array.isArray(add)) { const has = new Set(mine.map(x => (x && x.id != null ? "i" + x.id : DON.stable(x)))); return mine.concat(add.filter(x => !has.has(x && x.id != null ? "i" + x.id : DON.stable(x)))); }
    if (mine && add && typeof mine === "object" && typeof add === "object" && !Array.isArray(mine) && !Array.isArray(add)) { const o = Object.assign({}, mine); Object.keys(add).forEach(k => { o[k] = o[k] == null ? add[k] : this.fill(o[k], add[k]); }); return o; }
    return mine;
  },
  join(a, own) {
    const live = liveWorkout(), now = Date.now(), put = (k, v) => { Store.docs[k] = v; Store.meta.upd[k] = now; Store.meta.dirty[k] = true; }; Store.fresh();
    if (own) Object.keys(a.meta.dirty || {}).forEach(k => k !== "accord" && put(k, a.docs[k] ?? null)); // son espace : seulement ce qui n'était pas encore parti, comme à une connexion d'avant
    else Object.keys(a.docs).forEach(k => { const v = a.docs[k], m = Store.docs[k]; if (v == null || k === "accord" || (v.live && live)) return; // l'accord ne passe jamais d'une personne à une autre
      if (m == null) return put(k, v);
      const n = /^d-|^(favs|recipes|foods|fridge|notes|bilans|pains|prices|batch|imports)$/.test(k) ? this.fill(m, v) : k === "program" && v.customEx ? Object.assign({}, m, { customEx: this.fill(m.customEx || {}, v.customEx) }) : m;
      if (DON.stable(n) !== DON.stable(m)) put(k, n); });
    if (!Store.persist()) return false; // stockage plein : l'espace reste à part, rien n'est perdu
    LS.set(this.keys(a.s)[1], Object.assign({}, a.meta, { into: Store.meta.own, intoAt: now })); phMove(a.s, Store.sfx).then(() => diMoiSuit(a.s, Store.sfx)).then(() => render()).catch(() => {});
    Store.emit(); Sync.soon(); return true;
  },
  // après la première synchro réussie de cette page
  after() {
    ACCORD.apply(); if (this._done) return; this._done = true; const a = this.side(); if (!a) return;
    if (this.unknown(a.meta)) { if (this.proven(a)) this.join(a, true); return; }
    const no = a.meta.no || {}, uid = Store.meta.own; if (no[uid] >= a.ids.length || S.sheet || isEditing() || liveWorkout()) return;
    this.refuse(a); $$(".toast").forEach(x => { x.style.display = "none"; }); openSheet(this.sheet); // demandé une seule fois ; ensuite dans Profil
  },
  refuse(a) { LS.set(this.keys(a.s)[1], Object.assign({}, a.meta, { no: Object.assign({}, a.meta.no, { [Store.meta.own]: a.ids.length }) })); },
  sheet() {
    const a = ACC.side(); if (!a) return `<div><p class="sm">Il n'y a plus rien à ajouter.</p><button class="ghost" style="width:100%" data-act="closeSheet">Fermer</button></div>`;
    return `<div><h2 style="margin:0 0 4px">Ajouter ces notes à ton compte ?</h2><p class="sm" style="margin:0 0 6px"><b>${esc(donCount(a.ids))}</b>, noté${a.ids.length > 1 ? "s" : ""} sans compte sur cet appareil.</p>
      <p class="xs mut" style="margin:0 0 12px">${ACC.unknown(a.meta) ? "Attention : ce sont peut-être les données d'une autre personne, déconnectée avant la mise à jour. Ajoute-les seulement si elles sont à toi." : "Dis non si c'est une autre personne qui les a notées."} Ce que ton compte a déjà est gardé.</p>
      <button style="width:100%" data-act="accYes">Oui, elles sont à moi</button><button class="sec" style="width:100%;margin-top:8px" data-act="accNo">Non, les laisser à part</button></div>`;
  },
  // Profil : carte des notes laissées à part ; lignes de la carte de connexion
  cardHTML() {
    const a = Sync.sess() ? this.side() : null; if (!a) return "";
    return `<div class="card"><h2>Notes sans compte</h2><p class="xs mut">${esc(donCount(a.ids))} sur cet appareil, à part : ni dans ton compte, ni en ligne.</p><button class="small sec" data-act="accAsk">C'est à moi…</button></div>`;
  },
  loginHTML() {
    if (Store.meta.own) return `<p class="sm">Ta session a expiré. Reconnecte-toi${Store.meta.mail ? ` avec <b>${esc(Store.meta.mail)}</b>` : ""} pour reprendre la synchro : tes données sont toujours là.</p>`;
    return this.slots().some(x => x.meta.own) ? `<p class="xs mut">Les données du compte déconnecté sont gardées à part sur cet appareil : elles reviennent quand il se reconnecte.</p>` : "";
  }
};
const ACC_ACT = {
  accAsk: () => openSheet(ACC.sheet),
  accYes: () => { const a = ACC.side(); closeSheet(); if (a && ACC.join(a, false)) toast("Ajouté à ton compte"); render(); },
  accNo: () => { const a = ACC.side(); if (a) ACC.refuse(a); closeSheet(); toast("Laissé à part (Réglages › Compte et données)"); }
};
