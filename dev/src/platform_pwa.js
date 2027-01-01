// ===================== PLATEFORME : APP HORS-LIGNE (PWA) =====================
// Données : stockées sur l'appareil (fonctionne sans internet), synchronisées avec Supabase dès qu'il y a du réseau.
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast("Stockage de l'appareil plein !"); return false; } } };
const LS_raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const CFG = () => Object.assign({ url: (typeof BUILD_CFG !== "undefined" && BUILD_CFG.url) || "", anon: (typeof BUILD_CFG !== "undefined" && BUILD_CFG.anon) || "" }, LS.get("muscu_cfg", {}));

const Store = {
  docs: {}, meta: { upd: {}, dirty: {}, lastPull: null }, mode: "local", listeners: [], loaded: true, syncing: false, lastSync: null, syncErr: "", syncFull: "",
  sfx: "", keys: ACC.keys(""), leaving: false, closed: false, // espace ouvert : celui du compte, ou celui sans compte (comptes.js)
  init() {
    this.sfx = ACC.boot(); this.keys = ACC.keys(this.sfx); this.load();
    const uid = ACC.uid(Sync.sess()); if (uid) this.meta.own = uid;
    this.emit();
    try { const m = sessionStorage.getItem("muscu_msg"); if (m) { sessionStorage.removeItem("muscu_msg"); setTimeout(() => { if (!S.sheet) toast(m); }, 300); } } catch (e) {}
    // un autre onglet a écrit : relire ses données, ou suivre le changement de personne
    window.addEventListener("storage", e => { if (e.key === this.keys[1]) { if (this.fresh()) this.emit(); } else if (e.key === "muscu_sess" || e.key === ACC.CUR || e.key === null) ACC.follow(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) ACC.follow(); });
    window.addEventListener("online", () => { this.emit(); Sync.run(); });
    window.addEventListener("offline", () => this.emit());
    document.addEventListener("visibilitychange", () => { if (!document.hidden) Sync.run(); });
    setInterval(() => Sync.run(), 60000);
    Sync.run();
  },
  load() {
    const raw = LS_raw(this.keys[1]); this.docs = LS.get(this.keys[0], {}) || {}; this.meta = Object.assign({ upd: {}, dirty: {}, lastPull: null }, LS.get(this.keys[1], {})); this._raw = raw;
    Object.keys(this.docs).forEach(k => { if (this.docs[k] === null && !this.meta.dirty[k]) delete this.docs[k]; });
  },
  // deux onglets : relire avant d'écrire si l'autre a écrit entre-temps (sinon on remettait l'ancienne copie par-dessus ses notes)
  fresh() { const raw = LS_raw(this.keys[1]); if (raw === null || raw === this._raw) return false; this.load(); return true; },
  // les données d'abord ; si elles ne tiennent pas (stockage plein), le suivi n'avance pas non plus
  // full : la dernière écriture n'a pas tenu ; le bilan ne dit alors pas « Séance enregistrée » (finseance.js)
  full: false,
  persist() { if (this.closed) return false; if (!LS.set(this.keys[0], this.docs)) { this.full = true; return false; } const ok = LS.set(this.keys[1], this.meta); if (ok) this._raw = LS_raw(this.keys[1]); this.full = !ok; return ok; },
  get(id, def) { const v = this.docs[id]; return v !== undefined && v !== null ? v : def; },
  set(id, obj) { this.fresh(); this.docs[id] = obj; this.meta.upd[id] = Date.now(); this.meta.dirty[id] = true; this.persist(); this.emit(); Sync.soon(); },
  del(id) { this.fresh(); this.docs[id] = null; this.meta.upd[id] = Date.now(); this.meta.dirty[id] = true; this.persist(); this.emit(); Sync.soon(); },
  ids(prefix) { return Object.keys(this.docs).filter(k => k.startsWith(prefix) && this.docs[k]); },
  on(fn) { this.listeners.push(fn); },
  emit() { clearTimeout(this._emitT); this._emitT = setTimeout(() => this.listeners.forEach(f => f()), 30); },
  banner() {
    if (!navigator.onLine) return `<div class="banner">Hors-ligne : tout ce que tu notes est gardé sur l'appareil et sera synchronisé au retour d'internet.</div>`;
    if (window._updReady) return `<div class="banner row between"><span>✨ Nouvelle version disponible</span><button class="small" data-act="updNow">Mettre à jour</button></div>`;
    if (this.syncErr) return `<div class="banner">Synchro en pause : ${esc(this.syncErr)}</div>`;
    if (this.syncFull) return `<div class="banner">${esc(this.syncFull)}</div>`;
    return "";
  }
};

// ---------- Synchronisation Supabase ----------
const Sync = {
  sess() { return LS.get("muscu_sess", null); },
  setSess(s) { LS.set("muscu_sess", s); Store.mode = s ? "cloud" : "local"; },
  async api(path, opts = {}) {
    const c = CFG(); const s = await this.token(); if (!ACC.mine()) throw ACC.STOP; // jamais avec le jeton d'une autre personne
    const r = await fetch(c.url + path, Object.assign({}, opts, { headers: Object.assign({ apikey: c.anon, Authorization: "Bearer " + (s ? s.access_token : c.anon), "Content-Type": "application/json" }, opts.headers || {}) }));
    if (!r.ok) { let m = r.status + ""; try { const j = await r.json(); m = j.msg || j.message || j.error_description || j.error || m; } catch (e) {} throw Object.assign(new Error(m), { status: r.status }); }
    return r.status === 204 ? null : r.json().catch(() => null);
  },
  async auth(kind, email, password) {
    const c = CFG(); const path = kind === "signup" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
    const r = await fetch(c.url + path, { method: "POST", headers: { apikey: c.anon, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.msg || j.error_description || j.message || "Erreur " + r.status);
    if (!j.access_token) throw Object.assign(new Error("Compte créé : confirme ton e-mail puis connecte-toi."), { wait: true });
    if (ACC.enter({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user?.id, email: j.user?.email } })) return; // la page se rouvre sur les données de ce compte
    await this.run(true);
  },
  // Les données restent sur l'appareil, dans l'espace du compte ; ce qui n'a pas pu partir est gardé et partira à la prochaine connexion.
  async logout(msg) {
    const left = () => Object.keys(Store.meta.dirty).length;
    if (this.sess() && navigator.onLine && left()) { toast("Envoi de tes dernières modifications…"); await Promise.race([this.run(true), new Promise(r => setTimeout(r, 5000))]); }
    if (Store.leaving) return; const n = left(), a = ACC.anon();
    if (LS_raw(ACC.keys(a.s)[1]) === null) LS.set(ACC.keys(a.s)[1], { upd: {}, dirty: {}, lastPull: null });
    await this.end("local"); if (Store.leaving) return;
    LS.set("sp_pending", null); LS.set(ACC.CUR, { s: a.s }); this.setSess(null);
    ACC.restart(n ? `Déconnecté. À envoyer : ${n} modification${n > 1 ? "s" : ""}, gardée${n > 1 ? "s" : ""} ici jusqu'à ce que tu te reconnectes.` : msg || "Déconnecté. Tes données sont gardées ici : reconnecte-toi pour les revoir.");
  },
  // ferme la connexion aussi sur le serveur : « local » = cet appareil, « global » = tous. Vrai si le serveur l'a fait (hors ligne : non).
  async end(scope) {
    if (!this.sess() || !navigator.onLine) return false; const ctl = new AbortController(); let to;
    try {
      const s = await Promise.race([this.token(), new Promise(r => setTimeout(r, 4000))]), c = CFG(); if (!s || !ACC.mine()) return false;
      to = setTimeout(() => ctl.abort(), 4000); const r = await fetch(c.url + "/auth/v1/logout?scope=" + scope, { method: "POST", signal: ctl.signal, headers: { apikey: c.anon, Authorization: "Bearer " + s.access_token } }); return r.ok;
    } catch (e) { return false; } finally { clearTimeout(to); }
  },
  async logoutAll() {
    if (navigator.onLine && Object.keys(Store.meta.dirty).length) await Promise.race([this.run(true), new Promise(r => setTimeout(r, 5000))]); // d'abord envoyer : après, la connexion est fermée
    if (!await this.end("global")) { toast("Ça n'a pas marché : tes autres appareils restent connectés. Réessaie avec internet."); return; }
    closeSheet(); await this.logout("Déconnecté de tous tes appareils. Chacun se ferme en une heure au plus.");
  },
  // un seul renouvellement à la fois : deux demandes avec le même jeton pourraient fermer la connexion
  token() {
    const s = this.sess(); if (!s) return Promise.resolve(null); if (Date.now() <= s.expires_at - 60000) return Promise.resolve(s);
    if (this._rt !== s.refresh_token) { const p = this._rp = this.renew().finally(() => { if (this._rp === p) this._rt = null; }); this._rt = s.refresh_token; }
    return this._rp;
  },
  async renew() {
    let s = this.sess(); {
      const c = CFG(), rt = s.refresh_token, same = () => { const n = this.sess(); return !!n && n.refresh_token === rt; }; // déconnexion ou autre onglet pendant la demande
      const r = await fetch(c.url + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: c.anon, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: rt }) });
      if (!r.ok) { if (!same()) return this.sess(); if (r.status === 400 || r.status === 401) { this.setSess(null); throw new Error("reconnecte-toi dans Réglages › Compte et données"); } throw new Error("connexion"); }
      const j = await r.json(); if (!same()) return this.sess(); s = Object.assign(s, { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000 }); this.setSess(s);
    }
    return s;
  },
  // Envoie un paquet. Refusé car trop gros (413, limites de dev/migrations) : un par un, pour que les autres notes passent quand même.
  // Renvoie les noms refusés : ils restent « à envoyer » sur l'appareil. Compte plein : on s'arrête après 3 refus, inutile d'insister.
  async push(rows) {
    const no = new Set(), send = b => this.api("/rest/v1/docs?on_conflict=user_id,id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(b) });
    try { await send(rows); return no; } catch (e) { if (e === ACC.STOP || e.status !== 413) throw e; }
    for (const r of rows) {
      if (this.full >= 3) { no.add(r.id); continue; }
      try { await send([r]); } catch (e) { if (e === ACC.STOP || e.status !== 413) throw e; no.add(r.id); if (/plein/.test(e.message)) { this.full++; this.why = "plein"; } else this.why = this.why || "gros"; }
    }
    return no;
  },
  soon() { clearTimeout(this._t); this._t = setTimeout(() => this.run(), 1500); },
  async run(force) {
    const c = CFG(); const s = this.sess(); Store.mode = s ? "cloud" : "local";
    if (!c.url || !s || !navigator.onLine || Store.leaving || (Store.syncing && !force)) return;
    if (!ACC.mine()) { ACC.follow(); return; } // la session est celle d'une autre personne : rien ne part, la page ouvre son espace
    Store.syncing = true; const guard = () => { if (!ACC.mine()) throw ACC.STOP; };
    try {
      const sess = await this.token(); if (!sess) return; guard();
      // 1) récupérer les changements faits sur l'autre appareil (appliqués en une fois : un autre onglet ne voit jamais une moitié)
      const got = []; let last = Store.meta.lastPull;
      for (let page = 0; page < 50; page++) {
        const rows = await this.api(`/rest/v1/docs?select=id,data,deleted,server_ts&server_ts=gt.${encodeURIComponent(last || "1970-01-01T00:00:00Z")}&order=server_ts.asc&limit=500`); guard();
        if (!rows || !rows.length) break;
        got.push(...rows); last = rows[rows.length - 1].server_ts; if (rows.length < 500) break;
      }
      Store.fresh(); const remoteIds = new Set(got.map(r => r.id)); let changed = false;
      got.forEach(r => { if (Store.meta.dirty[r.id]) return; if (r.deleted) { if (Store.docs[r.id]) svnSuppr(r.id, 864e5); /* supprimée sur un autre appareil : ses photos d'ici partent un jour après (souvenirs.js) */ delete Store.docs[r.id]; } else Store.docs[r.id] = r.data; changed = true; });
      if (got.length) Store.meta.lastPull = last;
      if (Store.meta.firstSync) { Object.keys(Store.docs).forEach(k => { if (!remoteIds.has(k) && Store.docs[k]) { Store.meta.dirty[k] = true; Store.meta.upd[k] = Store.meta.upd[k] || Date.now(); } }); Store.meta.firstSync = false; }
      if (changed) Store.persist();
      // 2) envoyer ce qui a été modifié ici
      // ce qui s'efface part d'abord : ça libère de la place
      const big = {}, ids = Object.keys(Store.meta.dirty).sort((a, b) => (Store.docs[a] != null) - (Store.docs[b] != null)); let again = false; this.full = 0; this.why = "";
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100).filter(id => Store.meta.dirty[id]); if (!chunk.length) continue;
        const rows = chunk.map(id => ({ user_id: Store.meta.own, id, data: Store.docs[id] ?? null, deleted: Store.docs[id] == null, updated_at: new Date(Store.meta.upd[id] || Date.now()).toISOString() }));
        const sent = {}; chunk.forEach(id => { sent[id] = [Store.meta.upd[id], Store.docs[id]]; });
        const no = await this.push(rows); guard(); Store.fresh(); no.forEach(id => { big[id] = Store.meta.upd[id]; });
        // modifié pendant l'envoi (correction d'une séance…) : reste à envoyer, sinon la version d'avant revenait par-dessus (23/12)
        chunk.forEach(id => { if (no.has(id)) return; const v = Store.docs[id], w = sent[id][1]; if (Store.meta.upd[id] !== sent[id][0] || (v !== w && JSON.stringify(v) !== JSON.stringify(w))) { again = true; return; } delete Store.meta.dirty[id]; if (v === null) delete Store.docs[id]; });
        Store.persist();
      }
      Store.syncErr = ""; Store.syncFull = !Object.keys(big).length ? "" : this.why === "plein" ? "Ton espace en ligne est plein. Tes nouvelles notes restent sur cet appareil." : "Une note trop lourde n'a pas pu être envoyée. Elle reste sur cet appareil."; Store.lastSync = Date.now(); Store.persist(); if (changed || ids.length) Store.emit(); if (again) this.soon();
      ACC.after();
    } catch (e) { if (e === ACC.STOP) return; Store.syncErr = e.message || "erreur réseau"; Store.emit(); }
    finally { Store.syncing = false; }
  }
};

// ---------- IA : Google Gemini (clé gratuite) ----------
const aiSettings = () => Store.get("settings", {});
async function blobToB64(b) { return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(b); }); }
async function gemini(parts, json) {
  if (!ACCORD.ok()) throw { code: "no_key", message: ACCORD.NON }; // aucun envoi sans le « oui » du compte
  const key = aiSettings().geminiKey;
  if (!key) throw { code: "no_key", message: "Ajoute ta clé Gemini gratuite dans Réglages › Compte et données." };
  if (!navigator.onLine) throw { code: "offline", message: "Pas de connexion : réessaie dès que tu as internet." };
  const models = [...new Set([window._gemOK, aiSettings().model, "gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3.1-flash-lite"].filter(Boolean))];
  let last = null;
  for (const m of models) {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 40000);
    let r;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: json ? { responseMimeType: "application/json", temperature: 0.3 } : { temperature: 0.6 } }) }); }
    catch (e) { last = "délai dépassé"; continue; } finally { clearTimeout(to); }
    if ([404, 500, 503].includes(r.status)) { last = r.status === 503 ? "service surchargé, réessaie" : "modèle indisponible"; continue; }
    if (r.status === 429) throw { code: "rate_limited", message: "quota gratuit atteint, réessaie dans une minute" };
    const j = await r.json().catch(() => ({}));
    // clé refusée par le service : une phrase claire, jamais son message technique en anglais
    if (!r.ok && (r.status === 401 || /API[ _]key/i.test(JSON.stringify(j.error || "")))) throw { code: "no_key", message: "Ta clé Gemini est refusée : vérifie-la dans Réglages › Compte et données." };
    if (!r.ok) throw { code: "error", message: "erreur " + r.status };
    window._gemOK = m;
    return (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
  }
  throw { code: "error", message: last || "aucun modèle disponible" };
}
async function ai() { return aiSettings().geminiKey ? true : null; }
// Réponse dans la langue de l'appli (27/12). Les demandes restent en français : rien ne change pour les clés et les choix imposés.
function iaLangue() { const l = typeof I18N === "object" && I18N.lang ? I18N.lang : "fr-FR"; if (l.startsWith("fr")) return "";
  const i = langInfo(l); return `\n\nLangue : écris tous les textes lus par la personne (noms d'aliments et de plats, étapes, conseils, messages) en ${i.name} (${i.region}), naturellement, comme quelqu'un du pays. Garde telles quelles les clés JSON et les valeurs imposées ci-dessus.`; }
async function aiJSON(prompt, images) {
  const parts = [{ text: prompt + iaLangue() }];
  for (const b of images || []) parts.push({ inline_data: { mime_type: b.type || "image/jpeg", data: await blobToB64(b) } });
  const txt = await gemini(parts, true);
  try { return JSON.parse(txt.replace(/^```(json)?|```$/g, "").trim()); } catch (e) { const m = txt.match(/\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch (e2) {} throw { code: "error", message: "réponse illisible" }; }
}
async function aiText(prompt, onText) { const t = await gemini([{ text: prompt + iaLangue() }], false); onText && onText(t); return t; }

// ---------- Open Food Facts (base mondiale de produits, en ligne) ----------
const offLang = () => typeof I18N === "object" && I18N.lang ? I18N.lang.split("-")[0] : "fr"; // nom du produit dans la langue de l'appli s'il existe
function offToFood(p, code) {
  const n = p.nutriments || {}; const g = k => n[k + "_100g"] != null ? +n[k + "_100g"] : null;
  const kcal = g("energy-kcal") ?? (g("energy") != null ? g("energy") / 4.184 : null);
  if (kcal == null && g("proteins") == null) return null;
  return { name: (p["product_name_" + offLang()] || p.product_name_fr || p.product_name_es || p.product_name || "Produit").trim(), brand: (p.brands || "").split(",")[0].trim(), barcode: code || p.code || null,
    per100: { kcal: kcal || 0, p: g("proteins") || 0, c: g("carbohydrates") || 0, f: g("fat") || 0, fib: g("fiber") || 0, sugar: g("sugars") || 0, satfat: g("saturated-fat") || 0, salt: g("salt") || 0 },
    unit: p.serving_quantity ? Math.round(+p.serving_quantity) || null : null, src: "off",
    ...(Array.isArray(p.allergens_tags) && p.allergens_tags.length ? { allergens: p.allergens_tags.slice(0, 20) } : {}) }; // allergènes de l'étiquette (profil nutrition, lot L3)
}
async function offBarcode(code) {
  if (!navigator.onLine) return null;
  try { const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,product_name_fr,product_name_es,${offLang() === "fr" || offLang() === "es" ? "" : "product_name_" + offLang() + ","}brands,nutriments,serving_quantity,allergens_tags`); const j = await r.json(); return j.status === 1 ? offToFood(j.product, code) : null; } catch (e) { return null; }
}
async function offSearch(q) {
  if (!navigator.onLine) return [];
  try { const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=20&fields=code,product_name,product_name_fr,product_name_es,${offLang() === "fr" || offLang() === "es" ? "" : "product_name_" + offLang() + ","}brands,nutriments,serving_quantity,allergens_tags`);
    const j = await r.json(); return (j.products || []).map(p => offToFood(p, p.code)).filter(Boolean); } catch (e) { return []; }
}
const HAS_OFF = true;

// ---------- Carte « Synchro & IA » du profil ----------
function syncCardHTML() {
  const c = CFG(), s = Sync.sess();
  return `<div class="card"><h2>Synchronisation iPhone ↔ Mac</h2>
    ${!c.url ? `<p class="sm mut">Pas encore configurée.</p><label>URL Supabase</label><input id="cfgUrl" placeholder="https://xxxx.supabase.co"><label>Clé publique (anon)</label><input id="cfgAnon"><button class="small" style="margin-top:8px" data-act="cfgSave">Enregistrer</button>`
      : s ? `<p class="sm">Connecté : <b>${esc(s.user?.email || "")}</b><br><span class="xs mut">${Store.lastSync ? "Dernière synchro : " + new Date(Store.lastSync).toLocaleTimeString("fr-FR") : "Synchro en attente"}${Object.keys(Store.meta.dirty).length ? ` · ${Object.keys(Store.meta.dirty).length} modif(s) à envoyer` : ""}</span></p>
        <div class="row"><button class="small" data-act="syncNow">Synchroniser maintenant</button><button class="small sec" data-act="logout">Se déconnecter</button></div><button class="linkbtn" style="display:block;padding:12px 0 0;min-height:44px;font-size:13px;font-weight:400;color:var(--mut)" data-act="logoutAll">Se déconnecter de tous mes appareils…</button>${ACCORD.profilHTML()}${MC.delHTML()}`
      : `${ACC.loginHTML()}<p class="xs mut">Connecte-toi avec le même compte sur l'iPhone et le Mac pour avoir les mêmes données.</p><label>E-mail</label><input id="auEmail" type="email" autocomplete="username"><label>Mot de passe</label><input id="auPass" type="password" autocomplete="current-password">
        <div class="row" style="margin-top:8px"><button class="grow" data-act="login">Se connecter</button><button class="sec grow" data-act="signup">Créer le compte</button></div>${MC.forgotHTML()}${Store.meta.own ? `<button class="ghost" style="width:100%;margin-top:8px" data-act="logout">Se déconnecter de cet appareil</button>` : ""}`}
  </div>`;
}
// Réglages › Compte et données › Clés des photos et de l'analyse
function aiKeysHTML() {
  const st = aiSettings();
  return `<div class="card"><h2>Analyse et conseils</h2><p class="xs mut">Photo des plats, description, étiquettes, recettes, coach : Google Gemini (clé gratuite sur aistudio.google.com).</p>
    <label>Clé API Gemini</label><input id="aiKey" type="password" value="${esc(st.geminiKey || "")}" placeholder="AIza…"><button class="small" style="margin-top:8px" data-act="aiKeySave">Enregistrer</button>
    ${st.geminiKey ? `<span class="tag grn" style="margin-left:8px">clé enregistrée</span>` : ""}</div>
  <div class="card"><h2>Photos des plats</h2><p class="xs mut">Une photo réaliste générée pour chaque plat, collation ou recette créé par l'IA, puis gardée sur l'appareil. Service : Pollinations (enter.pollinations.ai → Keys), payé avec ton solde gratuit des Quêtes.</p>
    <label>Clé Pollinations</label><input id="pollKey" type="password" value="${esc(st.pollKey || "")}" placeholder="sk_…">
    <label>Qualité</label><select id="pollModel">${DIMG_MODELS.map(([v, l]) => `<option value="${v}" ${(st.pollModel || DIMG_MODELS[0][0]) === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <button class="small" style="margin-top:8px" data-act="pollSave">Enregistrer</button>${st.pollKey ? `<span class="tag grn" style="margin-left:8px">clé enregistrée</span>` : ""}
    ${S.pollBal ? `<p class="xs" style="margin-top:6px">${esc(S.pollBal)}</p>` : ""}</div>`;
}
const PLATFORM_ACT = Object.assign({}, ACC_ACT, {
  cfgSave: () => { LS.set("muscu_cfg", { url: $("#cfgUrl").value.trim().replace(/\/$/, ""), anon: $("#cfgAnon").value.trim() }); render(); },
  login: async () => { try { await Sync.auth("login", $("#auEmail").value.trim(), $("#auPass").value); if (!Store.leaving) toast("Connecté, synchro en cours"); } catch (e) { toast(e.message); } render(); },
  logout: () => Sync.logout(),
  logoutAll: () => openSheet(() => `<div><h2 style="margin:0 0 4px">Se déconnecter partout ?</h2><p class="sm">Ton compte se ferme ici et sur tous tes autres appareils. Utile si tu as perdu un téléphone. Tes données ne sont pas effacées.</p>
    <button style="width:100%;margin-top:8px" data-act="logoutAllOk">Se déconnecter partout</button><button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">Annuler</button></div>`),
  logoutAllOk: () => Sync.logoutAll(),
  updNow: () => location.reload(),
  syncNow: async () => { await Sync.run(true); toast(Store.syncErr ? "Erreur : " + Store.syncErr : "Synchronisé"); render(); },
  aiKeySave: () => { Store.set("settings", Object.assign({}, aiSettings(), { geminiKey: $("#aiKey").value.trim() })); toast("Clé Gemini enregistrée"); },
  pollSave: () => { const k = $("#pollKey").value.trim(); if (k && !/^sk_/.test(k)) { toast("La clé doit commencer par sk_"); return; }
    Store.set("settings", Object.assign({}, aiSettings(), { pollKey: k, pollModel: $("#pollModel").value })); Object.keys(DI.state).forEach(x => { if (DI.state[x] !== "ok") delete DI.state[x]; }); toast("Photos des plats : réglages enregistrés"); render(); }
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
// ---------- Mises à jour automatiques ----------
// jamais au milieu de quelque chose : fenêtre, texte, séance, fin de séance (« Ta séance », la carte, « Annuler »), partage, ajout de photos (le menu photo du téléphone fait passer l'app derrière)
const updAttend = () => !!(S.sheet || isEditing() || liveWorkout() || ["modif", "fin", "partage"].includes(S.tab) || (S.fin && inExpo()) || (S.tab === "histw" && S.snEdit) || Object.keys(SVN.w).length);
async function checkUpdate() {
  if (!navigator.onLine || typeof BUILD_VERSION === "undefined" || !location.protocol.startsWith("http")) return;
  if (typeof PHONE !== "undefined" && PHONE.host) return; // le support du format téléphone ne se recharge pas : l'app dans le cadre s'en charge
  try {
    const j = await (await fetch("version.json?t=" + Date.now(), { cache: "no-store" })).json();
    if (j.v && j.v !== BUILD_VERSION) {
      const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.update().catch(() => {});
      if (updAttend()) { window._updReady = true; Store.emit(); return; }
      toast("Mise à jour de l'app…"); setTimeout(() => updAttend() ? (window._updReady = true, Store.emit()) : (typeof PHONE !== "undefined" && PHONE.inPhone ? window.top : window).location.reload(), 800); // format téléphone : recharger aussi le cadre
    }
  } catch (e) {}
}
setTimeout(checkUpdate, 1500); setInterval(checkUpdate, 5 * 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkUpdate(); });

// ---------- App iPhone native : pont Apple Santé ----------
const NATIVE = () => !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.health);
window.onNativeHealth = data => {
  try {
    if (!data || data.available === false) return;
    const k = todayKey(); const d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || [];
    const before = JSON.stringify([d.steps, d.sleep, d.health]);
    if (data.steps != null) d.steps = Math.round(data.steps);
    if (data.sleepH != null && data.sleepH > 0) d.sleep = Math.round(data.sleepH * 4) / 4;
    d.health = { active: Math.round(data.activeKcal || 0), restingHR: data.restingHR || null, at: Date.now() };
    if (data.weightKg && data.weightDay === k && !d.weight) d.weight = Math.round(data.weightKg * 10) / 10;
    if (JSON.stringify([d.steps, d.sleep, d.health]) !== before || (data.weightKg && !day(k).weight && d.weight)) saveDay(k, d);
  } catch (e) {}
};
function askHealth() { if (NATIVE()) try { window.webkit.messageHandlers.health.postMessage({ type: "read" }); } catch (e) {} }
setTimeout(askHealth, 1200); setInterval(askHealth, 10 * 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) askHealth(); });
