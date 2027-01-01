// ===================== AMIS (lot 2) : le moteur =====================
// Facultatif : désactivé tant qu'on ne l'active pas (Profil › Amis), désactivable. Jamais public : seulement les amis acceptés.
// Hors ligne d'abord : tout ce qu'on publie va dans MON profil (documents « fp-… » de l'app, gardés sur l'appareil et
// synchronisés entre mes appareils), puis part chez mes amis dès qu'il y a du réseau (Wi-Fi ou 4G/5G) : file d'attente qui se
// vide toute seule (au retour d'internet, en revenant dans l'app, toutes les minutes). Statuts : « ⏳ En attente d'internet » /
// « ✓ Envoyée » / « 🔒 Moi seul ». Rien ne se perd si l'app est fermée.
// Jamais partagé : poids, mensurations, photos du corps, calories de la journée, pas, santé, notes perso.
// Serveur : partie AMIS de dev/schema.sql (l'app n'appelle que des fonctions fr_*, règles RLS). Écrans : friendsview.js.
// « var » et « function » : d'autres fichiers testent ces noms avec typeof (accueil.js, progres.js) ; friends.js est chargé en dernier.
var FR = { me: undefined, list: [], feed: [], inbox: [], shares: {}, people: {}, own: {}, threads: {}, ph: {}, loaded: false, net: true, err: "", busy: false, at: 0 };
var FR_KIND = { workout: ["🏋️", "sport", "Séance"], record: ["🏆", "sport", "Record"], program: ["📋", "sport", "Programme"],
  recipe: ["🍳", "food", "Recette"], meal: ["🍽️", "food", "Repas"], diet: ["📅", "food", "Diète"] };
var FR_EMOJI = ["🔥", "💪", "👏", "😮", "😂", "❤️"], FR_EMOJI_MORE = ["🙌", "🏆", "🤯", "👀", "💯", "😅", "🥵", "🫡", "🤝", "👍"];
var FR_FP = "fp-"; // mes publications (documents de l'app)

// ---------- réglages (document « settings », synchronisé entre mes appareils) ----------
function frSet() { try { return Store.get("settings", {}) || {}; } catch (e) { return {}; } }
function frSetSave(o) { Store.set("settings", Object.assign({}, frSet(), o)); }
function frAvail() { try { return typeof Sync !== "undefined" && typeof CFG === "function" && !!CFG().url && !!Sync.sess(); } catch (e) { return false; } }
function frOn() { return !!frSet().friendsOn && frAvail(); }
function frMeId() { try { const s = Sync.sess(); return (s && s.user && s.user.id) || null; } catch (e) { return null; } }
function frDefVis() { return frSet().frVis === "me" ? "me" : "friends"; }
function frLoads() { return frSet().frLoads !== false; } // « Montrer mes charges » (oui par défaut)
var frLS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

// ---------- identifiants ----------
// même séance (ou même record) = même identifiant, sur tous mes appareils : jamais de doublon chez les amis
function frUuid(s) {
  let a = 0x811c9dc5, b = 0x9e3779b9, c = 0x85ebca6b, d = 0x27d4eb2d;
  for (let i = 0; i < s.length; i++) { const k = s.charCodeAt(i);
    a = Math.imul(a ^ k, 0x01000193); b = Math.imul(b ^ k, 0x5bd1e995); c = Math.imul(c ^ k, 0x165667b1); d = Math.imul(d ^ k, 0x9e3779b1);
    a ^= d >>> 13; b ^= a >>> 15; c ^= b >>> 11; d ^= c >>> 17; }
  for (let r = 0; r < 4; r++) { a = Math.imul(a ^ (c >>> 16), 0x85ebca6b); b = Math.imul(b ^ (d >>> 13), 0xc2b2ae35); c = Math.imul(c ^ (a >>> 16), 0x27d4eb2f); d = Math.imul(d ^ (b >>> 15), 0x165667b1); }
  const h = [a, b, c, d].map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${"89ab"[parseInt(h[16], 16) & 3]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
function frRandUuid() { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return frUuid(uid() + Math.random() + Date.now()); }

// ---------- serveur ----------
// Une erreur réseau (pas d'internet, serveur injoignable) garde le travail dans la file ; une erreur du serveur (refus) l'en retire.
async function frCall(fn, body) {
  const c = CFG(); let s;
  try { s = await Sync.token(); } catch (e) { throw Object.assign(new Error(String(e && e.message || e)), { net: !/reconnecte/.test(String(e && e.message)), st: /reconnecte/.test(String(e && e.message)) ? 401 : 0 }); }
  if (!s) throw Object.assign(new Error("reconnecte-toi"), { st: 401 });
  let r;
  try { r = await fetch(`${c.url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: c.anon, Authorization: "Bearer " + s.access_token, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }); }
  catch (e) { throw Object.assign(new Error("Pas de connexion"), { net: true, st: 0 }); }
  if (!r.ok) { let m = "Erreur " + r.status, code = ""; try { const j = await r.json(); m = j.message || j.msg || m; code = j.code || ""; } catch (e) {} throw Object.assign(new Error(m), { st: r.status, code }); }
  return r.status === 204 ? null : frClean(fn, await r.json().catch(() => null)); // tout ce qui vient d'un autre compte est filtré ici (friendsclean.js)
}
function frRpc(fn, body) { return frCall(fn, body); } // nom du lot 1
const frKeep = e => !!(e && (e.net || !e.st || e.st >= 500 || e.st === 401 || e.st === 408 || e.st === 429 || /amis_ferme|amis_age/.test(String(e.message)))); // réessayer plus tard ? (Amis fermé pour ce compte, pas encore 16 ans : la file attend, sans message)
// un lien d'ami, de groupe ou de séance : tout de suite ; pendant l'essai d'Amis, seulement quand le serveur a dit « ouvert » (amisessai.js)
function frGate(fn) { return fn(); }
function frErr(e) {
  const m = String((e && e.message) || e || "");
  if (e && e.net || /Failed to fetch|NetworkError|Load failed|^connexion$/.test(m)) return "Pas de connexion : réessaie avec internet.";
  if ((e && e.code === "PGRST202") || /Could not find the function|does not exist/.test(m)) return "Amis n'est pas encore installé sur le serveur.";
  if (/amis_ferme/.test(m)) return "Amis n'est pas encore ouvert pour ton compte."; // hors de la liste d'accès (essai du 31/12)
  if (/amis_age/.test(m)) { if (typeof FR !== "undefined") FR.ageNo = true; return "Amis s'ouvre à 16 ans."; } // le serveur refuse : âge pas donné ou pas atteint
  if (/pseudo réservé/.test(m)) return "Ce pseudo est réservé. Choisis-en un autre.";
  if (/fr_profiles_pseudo|duplicate key|unique/.test(m)) return "Ce pseudo est déjà pris.";
  if (/fr_pseudo_ok/.test(m)) return "Pseudo : 3 à 20 caractères (lettres minuscules, chiffres, point, tiret bas).";
  if (/fr_name_ok/.test(m)) return "Écris ton prénom (40 caractères au plus).";
  if (/reconnecte/.test(m)) return "Reconnecte-toi dans Profil › Synchronisation.";
  return m.charAt(0).toUpperCase() + m.slice(1);
}
// photos : dossier privé « fr-photos/<mon id>/<publication>.jpg », lisible seulement par moi et mes amis (règles du serveur)
async function frStorage(method, path, body) {
  const [u, n] = String(path).split("/"), propre = typeof path === "string" && FR_UUID.test(u) && path === `${u}/${n}` && /^[^.]+?(-[23])?\.jpg$/.test(n) && FR_UUID.test(n.replace(/(-[23])?\.jpg$/, "")); // 3 photos au plus : id.jpg, id-2.jpg, id-3.jpg
  if (!propre || (method !== "GET" && u !== frMeId())) throw Object.assign(new Error("photo"), { st: 400 }); // jamais un autre chemin du serveur ; écrire et effacer : seulement les miennes
  const c = CFG(), s = await Sync.token(); if (!s) throw Object.assign(new Error("reconnecte-toi"), { st: 401 });
  const url = `${c.url}/storage/v1/object/${method === "GET" ? "authenticated/" : ""}fr-photos/${path}`;
  let r;
  try { r = await fetch(url, { method, headers: Object.assign({ apikey: c.anon, Authorization: "Bearer " + s.access_token }, body ? { "Content-Type": "image/jpeg", "x-upsert": "true" } : {}), body }); }
  catch (e) { throw Object.assign(new Error("Pas de connexion"), { net: true, st: 0 }); }
  if (!r.ok) throw Object.assign(new Error("photo " + r.status), { st: r.status });
  return r;
}

// ---------- mémoire hors ligne (dernier état connu du serveur, pour l'ouvrir sans internet) ----------
function frCacheSave() { // localStorage sert aussi à toutes les données de l'app : on n'y garde pas les grosses publications (diètes…)
  const feed = (FR.feed || []).slice(0, 40).map(x => JSON.stringify(x.payload || {}).length > 15000 ? Object.assign({}, x, { payload: {}, cut: true }) : x);
  frLS.set("muscu_fr_cache", { u: frMeId(), me: FR.me, list: FR.list, feed, inbox: (FR.inbox || []).slice(0, 30), at: FR.at });
}
function frCacheLoad() {
  const c = frLS.get("muscu_fr_cache", null); if (!c || !c.u || c.u !== frMeId()) return;
  Object.assign(FR, { me: c.me === undefined ? undefined : frClean("fr_me", c.me), list: frClean("fr_friends", c.list), feed: frClean("fr_feed", c.feed, true), inbox: frClean("fr_inbox", c.inbox), at: +c.at || 0, loaded: !!c.at }); frIndex();
}
// texte coupé avant l'envoi (limites du serveur) ; ce qui arrive des autres passe par frClean (friendsclean.js)
function frCut(t, n) { const a = Array.from(String(t == null ? "" : t)); return a.length > n ? a.slice(0, n - 1).join("") + "…" : a.join(""); }
// ce que j'ai signalé disparaît de chez moi tout de suite (gardé sur cet appareil, par compte)
function frHidKey() { return "muscu_fr_hid:" + (frMeId() || ""); }
function frHid() { return new Set(frLS.get(frHidKey(), [])); }
function frHidAdd(id) { if (!id) return; const L = frLS.get(frHidKey(), []).filter(x => x !== id); L.push(id); frLS.set(frHidKey(), L.slice(-500)); }
function frIndex() {
  const me = frMeId(), sh = {}, hid = frHid(); FR.people = {};
  if (hid.size) { FR.feed = (FR.feed || []).filter(s => !hid.has(s.id)); Object.keys(FR.own).forEach(u => { FR.own[u] = FR.own[u].filter(x => !hid.has(x.id)); }); }
  (FR.list || []).forEach(p => { FR.people[p.user_id] = p; });
  (FR.feed || []).forEach(s => { if (s.owner !== me) (sh[s.owner] = sh[s.owner] || []).push(s); });
  Object.keys(FR.own).forEach(u => { const ids = new Set((sh[u] || []).map(x => x.id)); sh[u] = (sh[u] || []).concat(FR.own[u].filter(x => !ids.has(x.id))).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))); });
  FR.shares = sh;
}
// mes amis (acceptés), les demandes reçues et envoyées (format du lot 1 : user_id, pseudo…)
function frFriends() { return (FR.list || []).filter(p => p.status === "friends"); }
function frRequests() { return (FR.list || []).filter(p => p.status === "received"); }
function frSent() { return (FR.list || []).filter(p => p.status === "sent"); }
function frName(p) { return (p && (p.name || p.pseudo)) || "Ami"; }
// à l'écran, ce que quelqu'un a écrit (prénom, pseudo, commentaire, nom de groupe ou de séance) n'est jamais traduit ; en français, rien ne change
function frMot(x) { return typeof I18N !== "undefined" && I18N.chain.length ? recupTel(x == null ? "" : x) : String(x == null ? "" : x); }
function frVu(p) { return p && (p.name || p.pseudo) ? frMot(p.name || p.pseudo) : "Ami"; }
// Un exercice du catalogue et un aliment de l'app se traduisent ; un exercice créé ou un plat écrit par la personne reste comme tapé.
const frListe = x => (Array.isArray(x) ? x : []).filter(i => i && typeof i === "object"); // liste envoyée par un autre : jamais supposée correcte
function frExVar(id) { return Object.keys(EX_DB).some(r => id.startsWith("v_" + r + "_") && (EX_DB[r][2] || []).some(x => varKey(r, x) === id)); } // variante du catalogue
function frExApp(x, id) { if (id) { id = String(id); return Object.prototype.hasOwnProperty.call(EX, id) || (/^v_/.test(id) && frExVar(id)); } if (!frExApp.n) frExApp.n = new Set(Object.values(EX).map(e => e.name)); return frExApp.n.has(x); }
function frEx(x, id) { return frExApp(x, id) ? String(x) : frMot(x); }
function frPlat(x) { x = String(x == null ? "" : x);
  if (!frPlat.n) frPlat.n = new Set(FOODS_BASE.map(f => f.name));
  return frPlat.n.has(x) || (/\s/.test(x) && typeof I18N !== "undefined" && I18N.chain.some(d => Object.prototype.hasOwnProperty.call(d, x))) ? x : frMot(x); } // plusieurs mots connus tels quels : un aliment du pays ou un plat proposé par l'app
function frTitre(s) { const x = String((s && s.title) || ""), P = (s && s.payload) || {}; if (!s) return "";
  if (s.kind === "record") return frEx(x, P.exId);
  if (s.kind === "meal") { // « Déjeuner : Poulet, Riz… » : le moment est écrit par l'app, chaque aliment est jugé à part
    const m = MEALS.find(k => x.startsWith(k + " : ")), r = m ? x.slice(m.length + 3) : x, f = /…$/.test(r) ? "…" : "", c = f ? r.slice(0, -1) : r, L = frListe(P.items).slice(0, 3).map(i => String(i.name || ""));
    return (m ? m + " : " : "") + (L.join(", ") === c ? L : c.split(", ")).map(frPlat).join(", ") + f; }
  return /^Diète \d+ jours$/.test(x) ? x : frMot(x); } // « Diète 7 jours » est écrit par l'app
function frInit(p) { return esc((Array.from(String(frName(p)).trim())[0] || "?").toUpperCase()); }
// pastille : demandes reçues + notifications non lues (réactions, commentaires, relances…)
function frBadge() { if (!frOn()) return 0; return frRequests().length + (FR.inbox || []).filter(n => !n.read && n.kind !== "request").length; }

// ---------- mes publications (dans MON profil d'abord) ----------
function frPost(id) { return Store.get(FR_FP + id, null); }
const frBon = p => !!p && typeof p.id === "string" && FR_UUID.test(p.id) && Object.prototype.hasOwnProperty.call(FR_KIND, p.kind) && !p.gone;
function frPosts() { return Store.ids(FR_FP).map(k => Store.get(k)).filter(frBon).sort((a, b) => (b.created || 0) - (a.created || 0)); }
function frPostByRef(kind, ref) { return frPosts().find(p => p.kind === kind && p.ref === String(ref) && !p.del) || null; }
function frPostState(p) { return p.vis === "me" ? "me" : (p.sent || 0) >= (p.upd || 0) ? "sent" : (p.failU || 0) >= (p.upd || 0) ? "fail" : "wait"; }
function frPostPut(p, quiet) { p.upd = Date.now(); Store.set(FR_FP + p.id, p); if (!quiet) frSoon(); return p; }
// publier (ou republier) : séance, programme, recette, repas, diète ; opt : vis, photo (image compressée), created
function frPublish(kind, ref, opt) {
  opt = opt || {}; const b = frBuild(kind, ref); if (!b) return null;
  const me = frMeId(), id = kind === "workout" ? frUuid(`${me}:w:${ref}`) : (frPostByRef(kind, ref) || {}).id || frRandUuid();
  const old0 = frPost(id), old = old0 && !old0.gone ? old0 : null;
  const p = Object.assign({}, old || {}, { id, kind, section: FR_KIND[kind][1], ref: String(ref), title: b.title, summary: b.summary, payload: b.payload,
    vis: opt.vis || (old && old.vis) || frDefVis(), created: (old && old.created) || opt.created || b.created || Date.now(), del: false, gone: false });
  const phs = (opt.photos || (opt.photo ? [opt.photo] : [])).filter(Boolean).slice(0, 3); // trois photos au plus (lot D du rangement)
  if (phs.length) { frPhSet(id, phs[0]); p.photo = { path: `${me}/${id}.jpg`, local: true }; p.more = phs.slice(1).map((d, i) => { const k = `${id}-${i + 2}`; frPhSet(k, d); return { path: `${me}/${k}.jpg`, local: true, k }; }); }
  const r = frPostPut(p); frRecSync(p); return r;
}
function frPostVis(id, vis) { const p = frPost(id); if (!p || p.gone) return; p.vis = vis === "me" ? "me" : "friends"; frPostPut(p);
  frRecSync(p); }
function frRecSync(p) { if (p && p.kind === "workout") frPosts().filter(r => r.kind === "record" && r.auto && !r.del && String(r.ref).split(":")[0] === p.ref && r.vis !== p.vis).forEach(r => { r.vis = p.vis; frPostPut(r); }); } // un record suit sa séance
// un record automatique a la visibilité de sa séance : « Moi seul » reste « Moi seul » (relecture sécurité, O4)
function frRecVis(wid) { const w = frPost(frUuid(`${frMeId()}:w:${wid}`)); return w && !w.gone && !w.del ? (w.vis === "me" ? "me" : "friends") : frDefVis(); }
// retirer une publication : elle part de chez les amis (la séance reste dans mon historique)
function frPostDel(id) { const p = frPost(id); if (!p || p.gone) return; p.del = true; frPostPut(p); }
function frPending() { return Store.ids(FR_FP).map(k => Store.get(k)).filter(p => frBon(p) && (p.sent || 0) < (p.upd || 0) && (p.failU || 0) < (p.upd || 0)); }
function frPostFail(p, e) { const cur = frPost(p.id); if (cur && !cur.gone) Store.set(FR_FP + p.id, Object.assign({}, cur, { failU: cur.upd || 0, fail: frErr(e) })); }
function frPostMark(id, u, extra, gone) {
  const cur = frPost(id); if (!cur) return;
  if (gone) { Store.set(FR_FP + id, { id, kind: cur.kind, ref: cur.ref, gone: true, upd: u, sent: u }); return; }
  const n = Object.assign({}, cur, extra || {}); if ((cur.upd || 0) <= u) n.sent = u; Store.set(FR_FP + id, n);
}
async function frSendPost(p) {
  const u = p.upd || 0;
  if (p.del || p.vis === "me") { // « Moi seul » et « Supprimer » : plus rien chez les amis (une photo sans publication visible n'est plus lisible, règle du SQL)
    if (p.srv) await frCall("fr_unpublish", { p_id: p.id });
    if (p.del) { if (p.photo && p.photo.path) await frStorage("DELETE", p.photo.path).catch(() => {}); frPhDel(p.id);
      for (const m of p.more || []) { if (m.path) await frStorage("DELETE", m.path).catch(() => {}); frPhDel(m.k || ""); } } // « Moi seul » garde les photos pour les remettre plus tard
    frPostMark(p.id, u, { srv: false }, !!p.del); return;
  }
  let photo = p.photo && p.photo.local ? { path: `${frMeId()}/${p.id}.jpg`, local: true } : p.photo || null; // photo pas encore partie : dans le dossier du compte d'aujourd'hui
  if (photo && photo.local) {
    const d = FR.ph["L:" + p.id] || await frPhGet(p.id);
    if (d) { const blob = await (await fetch(d)).blob(); await frStorage("POST", photo.path, blob); FR.ph[photo.path] = d; photo = { path: photo.path }; }
    else photo = null; // photo perdue avant l'envoi (app fermée trop tôt) : la séance part sans
  }
  const more = []; // la 2e et la 3e photo : <moi>/<publication>-2.jpg et -3.jpg
  if (photo) for (const [i, m] of (p.more || []).slice(0, 2).entries()) {
    const k = `${p.id}-${i + 2}`, path = `${frMeId()}/${k}.jpg`;
    if (m.local) { const d = FR.ph["L:" + k] || await frPhGet(k); if (!d) continue; await frStorage("POST", path, await (await fetch(d)).blob()); FR.ph[path] = d; }
    more.push({ path, k });
  }
  const net = frPay(p.kind, p.payload); if (!net) throw Object.assign(new Error("Publication illisible"), { st: 400 }); p = Object.assign({}, p, { payload: net });
  const c = frLoads() ? { summary: p.summary, payload: p.payload } : frNoLoads(p); // « Montrer mes charges » coupé : aucun kilo ne part, même pour une publication faite avant
  await frCall("fr_publish", { p: { id: p.id, section: p.section, kind: p.kind, ref: p.ref, title: frCut(p.title, 120) || "Publication", summary: frCut(c.summary, 200), payload: c.payload,
    photo: photo ? photo.path : null, photos: photo ? [photo.path].concat(more.map(m => m.path)) : null, created_at: new Date(frMs(p.created) || Date.now()).toISOString() } });
  if (p.photo && p.photo.local) frPhDel(p.id);
  (p.more || []).forEach(m => { if (m.local && m.k) frPhDel(m.k); });
  frPostMark(p.id, u, { srv: true, photo, more });
}

// ---------- photos en attente d'envoi : IndexedDB (localStorage, limité à ~5 Mo, garde toutes les données de l'app) ----------
var frPhDB = null;
function frIdb() {
  return frPhDB || (frPhDB = new Promise((ok, ko) => { if (typeof indexedDB === "undefined") return ko(new Error("pas d'IndexedDB"));
    const r = indexedDB.open("muscu_fr", 1); r.onupgradeneeded = () => r.result.createObjectStore("ph"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
}
function frIdbDo(mode, fn) { return frIdb().then(db => new Promise((ok, ko) => { const t = db.transaction("ph", mode), q = fn(t.objectStore("ph")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ko(t.error); })); }
function frPhGet(id) { return frIdbDo("readonly", st => st.get(id)).then(d => d || null).catch(() => null); }
function frPhSet(id, d) { // gardée tout de suite en mémoire ; si le téléphone refuse de la garder, on le dit
  FR.ph["L:" + id] = d;
  return frIdbDo("readwrite", st => st.put(d, id)).then(() => true).catch(() => { toast("Photo gardée seulement tant que l'app reste ouverte (stockage du téléphone plein)"); return false; });
}
function frPhDel(id) { delete FR.ph["L:" + id]; return frIdbDo("readwrite", st => st.delete(id)).catch(() => {}); }
function frPhLocal(id) { // ma photo pas encore envoyée (lue une fois dans IndexedDB, puis en mémoire)
  const k = "L:" + id, c = FR.ph[k]; if (typeof c === "string") return c;
  if (c === undefined) { FR.ph[k] = 0; frPhGet(id).then(d => { FR.ph[k] = d || null; if (d) frPaint(); }); }
  return "";
}

// mes publications redeviennent « Moi seul » : gardées dans l'app, plus rien chez les amis (Amis désactivé, ou compte supprimé)
function frPostsHome() {
  frPosts().filter(p => p.del).forEach(p => { frPhDel(p.id); frPostMark(p.id, p.upd || 0, null, true); }); // déjà supprimée par la personne : ne revient pas
  frPosts().forEach(p => { Store.set(FR_FP + p.id, Object.assign({}, p, { vis: "me", srv: false, sent: Date.now(), upd: Date.now() - 1 }, p.photo && !p.photo.local ? { photo: null } : {})); });
}
// pendant la suppression du compte : plus aucun envoi (une photo repartirait juste après l'effacement) ; l'envoi en cours se termine d'abord
async function frPause(on) { FR.stop = on; for (let i = 0; on && FR.busy && i < 100; i++) await new Promise(r => setTimeout(r, 100)); }
// compte supprimé (moncompte.js) : l'appareil oublie l'état d'Amis de CE compte ; les autres comptes de l'appareil ne bougent pas
async function frForget(wipe) {
  const me = frMeId(), st = frSet(); clearTimeout(frT); FR.stamp = null;
  if (wipe) for (const k of Store.ids(FR_FP)) { const id = k.slice(FR_FP.length); for (const n of ["", "-2", "-3"]) await frPhDel(id + n); } else frPostsHome(); // les trois photos de chaque publication
  if (st.friendsOn || st.frLeave) frSetSave({ friendsOn: false, frLeave: false, frLeavePh: [] });
  const q = frLS.get(FR_OUT, []); if (q.length) frLS.set(FR_OUT, q.filter(x => !frMine(x)));
  const c = frLS.get("muscu_fr_cache", null); if (c && (!c.u || c.u === me)) frLS.del("muscu_fr_cache");
  if (typeof cmForgetMine === "function") cmForgetMine(); // jours envoyés, « Copiée », pastilles : effacés avec le compte
  const n = frLS.get("muscu_fr_nudged", null); if (n) { Object.keys(n).forEach(k => { if (k.startsWith(me + ":")) delete n[k]; }); frLS.set("muscu_fr_nudged", n); }
}

// ---------- file d'attente des petites actions (réagir, commenter, accepter, relancer…) : propre à cet appareil ----------
var FR_OUT = "muscu_fr_out";
const frMine = x => !!x && !!x.u && x.u === frMeId(); // les actions d'un autre compte de cet appareil attendent son retour (sans compte : à personne)
function frQueue(fn, args, key, say) {
  if (!frMeId()) return; // pas de compte chargé : rien en attente (sinon l'action partirait sous le prochain compte)
  let q = frLS.get(FR_OUT, []); if (key) q = q.filter(x => x.key !== key || !frMine(x));
  q.push({ i: uid(), u: frMeId(), fn, args: args || {}, key: key || null, say: say !== false });
  if (!frLS.set(FR_OUT, q)) toast("Stockage du téléphone plein : cette action partira seulement si l'app reste ouverte"); // (gardée en mémoire par l'écran en cours)
  frSoon(400);
}
function frQueued(key) { return frLS.get(FR_OUT, []).some(x => x.key === key && frMine(x)); }
async function frSendOut() {
  for (let n = 0; n < 200; n++) {
    const q = frLS.get(FR_OUT, []).filter(frMine); if (!q.length) return; const o = q[0];
    try { await frCall(o.fn, o.args); }
    catch (e) { if (frKeep(e)) throw e; if (o.say) toast(frErr(e)); } // refusé par le serveur (ex. « déjà relancé aujourd'hui ») : on le dit et on passe
    frLS.set(FR_OUT, frLS.get(FR_OUT, []).filter(x => x.i !== o.i));
  }
}

// photos à retirer du serveur : celles qui n'ont pas pu l'être sont gardées et retentées plus tard (jamais oubliées en silence)
async function frPhDelAll(L) { const left = []; for (const ph of L) { try { await frStorage("DELETE", ph); } catch (e) { if (e && e.net) throw e; left.push(ph); } } return left.slice(0, 300); }
async function frPhRetry() { const st = frSet(), L = st.frPhLeft || [], me = frMeId(); if (!L.length || !frAvail() || !me) return;
  const mine = L.filter(p => String(p).startsWith(me + "/")), autres = L.filter(p => !String(p).startsWith(me + "/")); // celles d'un autre compte attendent son retour
  if (!mine.length) return; try { frSetSave({ frPhLeft: autres.concat(await frPhDelAll(mine)).slice(0, 300) }); } catch (e) {} }
// ---------- envoi + mise à jour (toute seule) ----------
var frT = null;
function frSoon(ms) { clearTimeout(frT); frT = setTimeout(frFlush, ms == null ? 800 : ms); }
async function frFlush() {
  if (FR.stop) return; // compte en cours de suppression
  if (FR.busy) { FR.again = true; return; }
  const st = frSet(), online = typeof navigator === "undefined" || navigator.onLine !== false;
  if (st.frLeave) { // désactivé (peut-être hors ligne) : on finit de tout retirer du serveur avant toute autre chose, même après une réactivation
    if (!frAvail() || !online) return;
    try { const left = await frPhDelAll(st.frLeavePh || []); await frCall("fr_leave"); frSetSave({ frLeave: false, frLeavePh: [], frPhLeft: left }); }
    catch (e) { return; }
  }
  if (online && (st.frPhLeft || []).length) await frPhRetry();
  if (!frOn()) return;
  try { frAutoRecords(); } catch (e) {} // mes records vont dans MON profil tout de suite, même hors ligne
  if (!online) { if (FR.net) { FR.net = false; frPaint(); } return; }
  FR.busy = true;
  try {
    if (FR.me === undefined || !FR.me) FR.me = (await frCall("fr_me")) || null;
    if (FR.me) {
      for (const p of frPending()) { try { await frSendPost(p); } catch (e) { if (frKeep(e)) throw e; await frCall("fr_me"); frPostFail(p, e); } } // refusée (ex. trop longue) : marquée « pas envoyée », les autres partent ; mais d'abord, Amis encore ouvert ? (une photo refusée par le stockage ne le dit pas : fermé ou trop jeune, fr_me répond amis_ferme ou amis_age et la file attend)
      await frSendOut();
    }
    await frRefresh(); FR.net = true; FR.err = "";
    if (typeof frAfterFlush === "function") await frAfterFlush(); // écran ouvert (commentaires, profil d'un ami) : à jour aussi
  } catch (e) { if (e && e.net) FR.net = false; else { FR.net = true; FR.err = frErr(e); if (/amis_ferme|amis_age/.test(String(e && e.message))) FR.err = ""; } } // fermé ou trop jeune : rien à dire, la file attend
  FR.busy = false; frPaint();
  if (FR.again) { FR.again = false; frSoon(300); }
}
async function frRefresh() {
  // rien de nouveau (même empreinte) : on ne recharge pas tout ; au moins une fois toutes les 10 minutes quand même
  let st = null; try { st = await frCall("fr_stamp"); } catch (e) { if (e && e.net) throw e; }
  if (st && typeof st === "string" && st === FR.stamp && FR.loaded && FR.me && Date.now() - (FR.at || 0) < 600000) return;
  FR.stamp = typeof st === "string" ? st : null;
  FR.me = (await frCall("fr_me")) || null;
  if (FR.me) {
    const [list, feed, inbox] = await Promise.all([frCall("fr_friends"), frCall("fr_feed", { p_limit: 60 }), frCall("fr_inbox", { p_limit: 50 })]);
    FR.list = list || []; FR.feed = feed || []; FR.inbox = inbox || [];
    const ok = new Set(frFriends().map(p => p.user_id)); Object.keys(FR.own).forEach(u => { if (!ok.has(u)) delete FR.own[u]; });
  } else { FR.list = []; FR.feed = []; FR.inbox = []; FR.own = {}; }
  frIndex(); FR.loaded = true; FR.at = Date.now(); frCacheSave();
}
// tout ce qu'un ami a publié (son profil) ; lot 1 : frLoadShares(uid)
async function frLoadShares(u) {
  if (!frOn() || !u) return;
  try { FR.own[u] = (await frCall("fr_feed", { p_owner: u, p_limit: 100 })) || [];
    FR.feed = (FR.feed || []).map(x => x.cut && x.owner === u ? (FR.own[u].find(y => y.id === x.id && !y.cut) || x) : x); frIndex(); } catch (e) { if (!FR.own[u]) FR.own[u] = []; } // le contenu complet remplace celui du fil
  frPaint();
}
async function frLoad() { return frFlush(); } // nom du lot 1
function frPaint() {
  if (typeof render !== "function") return;
  const editing = typeof isEditing === "function" && isEditing();
  if (["friends", "amis", "home", "profile", "progress"].includes(S.tab)) render();
  else if (S.tab === "explore" && !editing) { const y = window.scrollY, xs = [...document.querySelectorAll(".xscroll")].map(e => e.scrollLeft); render(); window.scrollTo(0, y); document.querySelectorAll(".xscroll").forEach((e, i) => { if (xs[i]) e.scrollLeft = xs[i]; }); } // « Cuisiné par tes amis » : la photo arrivée s'affiche (recherche et défilement gardés)
  if (S.sheet && !editing && typeof renderSheet === "function") renderSheet();
}

// ---------- séances et records : ce qui est publié (jamais le poids, les calories, les notes) ----------
function frEq(id) { return (typeof EX_EQ !== "undefined" && EX_EQ[id]) || getEx(id).eq || ""; }
const frR1 = n => Math.round(n * 10) / 10;
function frStreakWeeks(ws) {
  ws = ws || workouts().filter(w => !w.live); const wk = new Set(ws.map(w => weekKey(new Date(w.start))));
  const d = new Date(); if (!wk.has(weekKey(d))) d.setDate(d.getDate() - 7);
  let n = 0; while (wk.has(weekKey(d)) && n < 520) { n++; d.setDate(d.getDate() - 7); }
  return n;
}
function frBestSet(sets, mt) {
  let best = null, bs = -Infinity; const bw = typeof bwNow === "function" ? bwNow() : 75; // poids du corps : seulement pour choisir la série, jamais publié
  sets.forEach(s => { const sc = typeof setScore === "function" ? setScore(s, mt, bw) : (+s.w || 0) * (1 + (+s.r || 0) / 30) + (+s.r || 0) / 1000;
    if (sc > bs || (sc === bs && (+s.r || 0) > (+(best || {}).r || 0))) { bs = sc; best = s; } });
  return best;
}
const frSetOut = (s, loads) => { const o = {}; if (loads && +s.w) o.w = +s.w; if (+s.r) o.r = +s.r; if (+s.sec) o.sec = +s.sec; if (+s.km) o.km = +s.km; return o; };
// records de cette séance : un par exercice (le premier type : charge max, 1 rep, moins d'aide, reps…)
function frWorkoutRecs(wid) {
  if (typeof recordLog !== "function" || typeof pgDone !== "function") return [];
  const by = {}; recordLog(pgDone()).ev.forEach(e => { if (e.wid === wid && (!by[e.exId] || e.pri < by[e.exId].pri)) by[e.exId] = e; });
  return Object.values(by).sort((a, b) => a.pos - b.pos);
}
function frPrevBest(e) { // « (avant 145 kg) » : la charge la plus lourde des séances d'avant
  if (!["charge", "one"].includes(e.type)) return null; let b = null;
  workouts().forEach(w => { if (w.live || w.start >= e.date) return; (w.ex || []).forEach(x => { if (x.id === e.exId) workSets(x).forEach(s => { if (+s.w > 0 && (b == null || +s.w > b)) b = +s.w; }); }); });
  return b;
}
function frRecPayload(e, loads) {
  const g = getEx(e.exId), s = e.set || {}, p = Object.assign({ exId: e.exId, name: g.name, eq: frEq(e.exId), mt: e.mt, type: e.type, wid: e.wid, date: e.date }, frSetOut(s, loads));
  if (loads && e.mt === "wr" && +s.w > 0 && +s.r > 0) p.e1rm = frR1(e1rm({ w: +s.w, r: +s.r }));
  if (loads) { const pv = frPrevBest(e); if (pv != null && pv < (+s.w || 0)) p.prev = pv; }
  return p;
}
function frRecVal(p) { // « 150 kg × 3 », « 12 reps », « 1:15 », « 6 km » ; charges masquées : seulement les reps
  const mt = p.mt || "wr";
  if (p.w == null && ["wr", "lest", "assist"].includes(mt)) return p.r ? `${p.r} reps` : "";
  try { return typeof pgRecVal === "function" ? pgRecVal({ w: p.w || 0, r: p.r || 0, sec: p.sec || 0, km: p.km || 0 }, mt) : `${p.w} kg × ${p.r}`; } catch (e) { return ""; }
}
function frRecLabel(p) { try { return typeof recordLabel === "function" && REC_LABELS[p.type] ? recordLabel(p.type, p) : "record"; } catch (e) { return "record"; } }
function frRecordBuild(e) {
  const p = frRecPayload(e, frLoads()), v = frRecVal(p);
  return { title: p.name, summary: `${frRecLabel(p)}${v ? " · " + v : ""}`, payload: p };
}
// « Montrer mes charges » coupé au moment de l'envoi : on retire tous les kilos (charges, volume, 1RM, record d'avant)
function frNoLoads(p) {
  const P = clone(p.payload || {});
  if (p.kind === "record") { delete P.w; delete P.e1rm; delete P.prev; const v = frRecVal(P); return { summary: `${frRecLabel(P)}${v ? " · " + v : ""}`, payload: P }; }
  if (p.kind !== "workout") return { summary: p.summary, payload: p.payload };
  P.loads = false; delete P.vol;
  P.ex = (P.ex || []).map(e => { const o = Object.assign({}, e, { best: frSetOut(e.best || {}, false) }); delete o.one; delete o.e1; return o; });
  P.recs = (P.recs || []).map(r => { const o = Object.assign({}, r); delete o.w; delete o.prev; return o; });
  const sum = [typeof fmtDurH === "function" ? fmtDurH((P.dur || 0) * 60000) : `${P.dur || 0} min`, `${P.sets || 0} séries`, P.recs.length ? `${P.recs.length} 🏆` : ""].filter(Boolean).join(" · ");
  return { summary: sum, payload: P };
}
function frWorkoutBuild(w) {
  if (!w || w.live) return null; const loads = frLoads(); let sets = 0, vol = 0; const grp = {};
  const ex = (w.ex || []).map(e => {
    const ss = workSets(e); if (!ss.length) return null; const g = getEx(e.id), mt = mtOf(e.id), best = frBestSet(ss, mt); sets += ss.length;
    let one = 0, e1 = 0;
    ss.forEach(s => { if (mt === "wr" && +s.w > 0 && +s.r > 0) { vol += +s.w * +s.r; e1 = Math.max(e1, e1rm({ w: +s.w, r: +s.r })); if (+s.r === 1) one = Math.max(one, +s.w); } });
    (g.prim || []).forEach(m => { const n = (MUSCLES[m] || [])[1]; if (n) grp[n] = (grp[n] || 0) + ss.length; });
    const o = { id: e.id, name: g.name, eq: frEq(e.id), mt, n: ss.length, best: frSetOut(best || {}, loads) };
    if (loads && one) o.one = one; if (loads && e1) o.e1 = frR1(e1);
    return o;
  }).filter(Boolean);
  if (!ex.length) return null;
  const dur = Math.round((typeof sxDurMs === "function" ? sxDurMs(w, w.end || Date.now()) : (w.end || Date.now()) - w.start) / 60000);
  const recs = frWorkoutRecs(w._id).map(e => { const p = frRecPayload(e, loads); return { exId: p.exId, name: p.name, type: p.type, mt: p.mt, w: p.w, r: p.r, sec: p.sec, km: p.km, prev: p.prev }; });
  const muscles = Object.entries(grp).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
  const payload = { name: w.name || "Séance", start: w.start, end: w.end, dur, sets, ex, recs, muscles, streak: frStreakWeeks(), loads };
  if (loads && vol) payload.vol = Math.round(vol);
  const sum = [typeof fmtDurH === "function" ? fmtDurH(dur * 60000) : `${dur} min`, payload.vol ? `${payload.vol.toLocaleString("fr-FR")} kg` : `${sets} séries`, recs.length ? `${recs.length} 🏆` : ""].filter(Boolean).join(" · ");
  return { title: w.name || "Séance", summary: sum, payload, created: w.end || w.start };
}
// records partagés automatiquement (oui par défaut, décision du 05/12) : seulement les séances terminées depuis l'activation
function frAutoRecords() {
  const st = frSet(), me = frMeId(); if (st.frRecAuto === false || !st.frSince || !me || typeof recordLog !== "function") return;
  const done = workouts().filter(w => !w.live && (w.end || w.start) >= st.frSince); if (!done.length) return;
  const sig = done.map(w => w._id + (w.end || 0)).join(); if (FR._recSig === sig) return; FR._recSig = sig;
  done.forEach(w => frWorkoutRecs(w._id).forEach(e => {
    const id = frUuid(`${me}:r:${e.wid}:${e.exId}`); if (Store.get(FR_FP + id)) return; // déjà publié, ou retiré à la main : jamais recréé
    frPostPut(Object.assign({ id, kind: "record", section: "sport", ref: `${e.wid}:${e.exId}`, vis: frRecVis(e.wid), created: w.end || e.date, auto: true }, frRecordBuild(e)), true);
  }));
}

// ---------- programme, recette, repas, diète (partagés à la main) ----------
function frCustomOf(ids) { const out = {}; ids.forEach(id => { const g = getEx(id); if (!(typeof EX !== "undefined" && EX[id]) && g.name !== id) out[id] = { name: g.name, cat: g.cat, prim: g.prim || [], sec: g.sec || [], eq: frEq(id), mt: mtOf(id) }; }); return out; }
function frBuild(kind, ref) {
  if (kind === "workout") { const w = Store.get(ref); return w ? frWorkoutBuild(Object.assign({ _id: ref }, w)) : null; }
  if (kind === "program") {
    const R = typeof progRec === "function" ? progRec(ref) : null; if (!R || !R.sessions) return null; const names = Object.keys(R.sessions); if (!names.length) return null;
    const ids = [...new Set(names.flatMap(n => R.sessions[n].ex || []))];
    return { title: R.name, summary: `${names.length} séance${names.length > 1 ? "s" : ""} · ${ids.length} exercices`, payload: { name: R.name, sessions: clone(R.sessions), custom: frCustomOf(ids) } };
  }
  if (kind === "recipe") {
    const r = recipes().find(x => x.id === ref); if (!r) return null; const f = recipeAsFood(r);
    return { title: r.name, summary: `${r.portions || 1} part${(r.portions || 1) > 1 ? "s" : ""} · ${r0(f.per100.kcal * f.unit / 100)} kcal la part`, payload: { name: r.name, portions: r.portions, cookedG: r.cookedG, ings: r.ings } };
  }
  if (kind === "meal") {
    const d = day(S.day); const e = (d.entries || []).find(x => x.id === ref); if (!e) return null;
    const ents = e.meal ? d.entries.filter(x => x.meal === e.meal) : [e];
    const kcal = ents.reduce((a, x) => a + (x.n?.kcal || 0), 0), p = ents.reduce((a, x) => a + (x.n?.p || 0), 0);
    return { title: e.meal ? `${e.meal} : ${ents.map(x => x.name).slice(0, 3).join(", ")}${ents.length > 3 ? "…" : ""}` : e.name, summary: `${ents.length} aliment${ents.length > 1 ? "s" : ""} · ${r0(kcal)} kcal · P ${r0(p)} g`,
      payload: { meal: e.meal || "", items: ents.map(x => ({ name: x.name, brand: x.brand || "", g: x.g, per100: x.per100, unit: x.unit || null })) } };
  }
  if (kind === "diet") {
    const P = Store.get("mealplan", null); if (!P?.days?.length) return null;
    const kcal = P.days.reduce((a, d) => a + d.meals.reduce((t, m) => t + (+m.kcal || 0), 0), 0) / P.days.length;
    return { title: `Diète ${P.days.length} jours`, summary: `≈ ${r0(kcal)} kcal par jour · ${P.days[0].meals.length} repas`, payload: { days: P.days, shopping: P.shopping || [], kcal } };
  }
  return null;
}
// « Copier » : dans mes données, avec les fonctions existantes (séances, programmes, recettes, journal, plan de repas)
function frAddCustom(custom) {
  const ids = Object.keys(custom || {}).filter(id => !(typeof EX !== "undefined" && EX[id])); if (!ids.length) return;
  const doc = clone(Store.get("program", {})); doc.customEx = doc.customEx || {};
  ids.forEach(id => { if (!doc.customEx[id]) { const c = custom[id]; doc.customEx[id] = { id, name: c.name, cat: c.cat || "Mes exercices", prim: c.prim || [], sec: c.sec || [], focus: c.prim || [], eq: c.eq || "autre", mt: c.mt || "wr" }; } });
  Store.set("program", doc);
}
const FR_CUT = "Il faut internet pour copier cette publication";
// frApply.ok : true seulement si la copie est vraiment faite (sinon pas de « ✓ Copiée », ni de notification plus tard)
function frApply(s) { frApply.ok = false; const m = frApply0(s); frApply.ok = frApply0.ok === true; frApply0.ok = false; return m; }
function frApply0(s) {
  if (s.cut) return FR_CUT; // gardée hors ligne sans son contenu : la copier remplacerait ma diète par du vide
  const P = s.payload || {}, from = frName(FR.people[s.owner]) || "un ami";
  // un document de l'app ne dépasse pas 1 Mo (synchro) : passé 800 Ko, on ne copie plus dedans (relecture sécurité)
  const plein = k => { try { return JSON.stringify(Store.get(k, {}) || {}).length + JSON.stringify(P).length > 800000; } catch (e) { return true; } };
  const PLEIN = "Plus de place pour copier : retire d'abord d'anciennes séances, programmes ou recettes";
  if ((s.kind === "workout" || s.kind === "program") && plein("program")) return PLEIN;
  if (s.kind === "recipe" && plein("recipes")) return PLEIN;
  if (s.kind === "workout") {
    const custom = {}; (P.ex || []).forEach(e => { if (!(typeof EX !== "undefined" && EX[e.id])) custom[e.id] = { name: e.name, cat: e.cat, prim: e.prim, sec: e.sec, eq: e.eq, mt: e.mt }; }); frAddCustom(custom);
    const doc = clone(Store.get("program", {})); doc.templates = doc.templates || {};
    let name = P.name || "Séance"; const all = program(); if (all[name]) name = `${P.name} (${from})`; let i = 2; while (all[name]) name = `${P.name} (${from} ${i++})`;
    doc.templates[name] = { warmup: false, ex: (P.ex || []).map(e => e.id) }; Store.set("program", doc);
    frApply0.ok = true; return `« ${frMot(name)} » ajoutée à tes séances`;
  }
  if (s.kind === "program") {
    if (typeof progCreate !== "function") return "Les programmes ne sont pas disponibles ici";
    frAddCustom(P.custom); progCreate(`${P.name} (${from})`, clone(P.sessions || {}), false);
    frApply0.ok = true; return `Programme « ${frMot(P.name)} » ajouté à tes programmes`;
  }
  if (s.kind === "recipe") {
    const doc = clone(Store.get("recipes", { items: [] })); doc.items = doc.items || [];
    doc.items.unshift({ id: uid(), name: P.name, portions: P.portions, cookedG: P.cookedG, ings: clone(P.ings || []) }); Store.set("recipes", doc);
    frApply0.ok = true; return `« ${frMot(P.name)} » ajoutée à tes recettes`;
  }
  if (s.kind === "meal") {
    updDay(d => (P.items || []).forEach(x => d.entries.push(makeEntry({ name: x.name, brand: x.brand, per100: x.per100, unit: x.unit, src: "ami" }, x.g, P.meal || null))));
    frApply0.ok = true; return `Repas noté le ${fmtDay(S.day)}`;
  }
  if (s.kind === "diet") {
    // copiée telle quelle (le cahier) ; sans le texte d'image de l'ami : la photo du plat se fait depuis son nom, chez moi
    const days = clone(P.days || []).map(d => Object.assign(d, { meals: d.meals.map(m => { const o = Object.assign({}, m); delete o.photo_en; return o; }) }));
    Store.set("mealplan", { days, shopping: clone(P.shopping || []), created: Date.now(), from });
    frApply0.ok = true; return "Diète copiée telle quelle";
  }
  return "Rien à copier";
}

// ---------- photos (facultatives) : compressées sur l'appareil, gardées ici tant qu'elles ne sont pas envoyées ----------
async function frCompress(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const k = Math.min(1, 1080 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement("canvas");
    cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    let q = 0.74, d = cv.toDataURL("image/jpeg", q); while (d.length > 600000 && q > 0.35) { q -= 0.12; d = cv.toDataURL("image/jpeg", q); }
    return d;
  } finally { URL.revokeObjectURL(url); }
}
// image d'une publication : la mienne pas encore envoyée (sur l'appareil), sinon téléchargée (avec mon compte) et gardée en mémoire
function frPhotoURL(path, id) {
  if (id) { const d = frPhLocal(id); if (d) return d; }
  if (!path) return ""; const c = FR.ph[path];
  if (c === undefined && frOn() && navigator.onLine) {
    FR.ph[path] = 1;
    frStorage("GET", path).then(r => r.blob()).then(b => { if (!/^image\/(jpeg|png|webp)$/.test(b.type) || b.size > 2097152) throw new Error("photo"); FR.ph[path] = URL.createObjectURL(b); frPaint(); }).catch(e => { FR.ph[path] = e && e.net ? undefined : 2; });
  }
  return typeof c === "string" ? c : "";
}

// ---------- relancer un ami (« Flemme ») : 1 fois par jour et par ami ----------
function frCanNudge(p) {
  if (!p || p.status !== "friends") return false; const t = p.last_active ? Date.parse(p.last_active) : 0;
  return !t || Date.now() - t > 2 * 864e5;
}
function frNudgedToday(u) { return (frLS.get("muscu_fr_nudged", {}) || {})[frMeId() + ":" + u] === todayKey(); }
function frNudge(u) {
  if (frNudgedToday(u)) return false; const m = frLS.get("muscu_fr_nudged", {}) || {}; m[frMeId() + ":" + u] = todayKey(); frLS.set("muscu_fr_nudged", m);
  frQueue("fr_nudge", { p_to: u }, "nudge:" + u); return true;
}

// ---------- contacts : seulement si les deux l'ont activé ; numéros normalisés puis réduits à une empreinte sur l'appareil (fermé pour l'instant : FR_CONTACTS_OPEN) ----------
function frContactsAvail() { return typeof navigator !== "undefined" && !!(navigator.contacts && navigator.contacts.select); }
// numéro → format international (+33…, +34…) ; « 06 12 34 56 78 » = France, « 612 345 678 » = Espagne (à valider)
function frPhoneNorm(t) {
  let d = String(t || "").replace(/[^\d+]/g, ""); if (d.startsWith("00")) d = "+" + d.slice(2);
  if (d.startsWith("+")) return /^\+\d{8,15}$/.test(d) ? d : null;
  if (/^0[1-9]\d{8}$/.test(d)) return "+33" + d.slice(1);
  if (/^[6789]\d{8}$/.test(d)) return "+34" + d;
  return /^\d{11,15}$/.test(d) ? "+" + d : null;
}
async function frPhoneHash(e164) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("muscu:" + e164));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

// ---------- démarrage : la file se vide toute seule ----------
(function frBoot() {
  if (typeof PHONE !== "undefined" && PHONE.host) return; // grand écran : c'est l'app dans le cadre qui s'en occupe
  frCacheLoad(); FR.net = typeof navigator === "undefined" || navigator.onLine !== false;
  window.addEventListener("online", () => frSoon(200));
  window.addEventListener("offline", () => { FR.net = false; frPaint(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) frSoon(300); });
  setInterval(frFlush, 60000);
  setTimeout(frFlush, 1200);
})();

// ---------- QR code (pour « Mon QR code » : le lien d'invitation, lu par l'appareil photo du téléphone) ----------
// Encodeur QR minimal (octets, correction M, versions 1 à 10), d'après l'algorithme de référence (Project Nayuki, licence MIT).
function frQR(text) {
  const ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLK = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const bytes = [...new TextEncoder().encode(text)];
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; } return r; };
  const cap = v => Math.floor(raw(v) / 8) - ECC[v] * BLK[v];
  let ver = 1; while (ver <= 10 && 4 + (ver < 10 ? 8 : 16) + bytes.length * 8 > cap(ver) * 8) ver++;
  if (ver > 10) return "";
  const bits = [], put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  const capBits = cap(ver) * 8; put(0, Math.min(4, capBits - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < capBits; p ^= 0xEC ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a << 1 | b, 0));
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };
  const div = (() => { const n = ECC[ver], r = new Array(n).fill(0); r[n - 1] = 1; let root = 1;
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; })();
  const rem = d => { const r = div.map(() => 0); d.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }); return r; };
  const nb = BLK[ver], el = ECC[ver], rc = Math.floor(raw(ver) / 8), ns = nb - rc % nb, sl = Math.floor(rc / nb), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + sl - el + (i < ns ? 0 : 1)); k += d.length; const e = rem(d); if (i < ns) d.push(0); blocks.push(d.concat(e)); }
  const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== sl - el || j >= ns) cw.push(b[i]); });
  const N = ver * 4 + 17, M = [...Array(N)].map(() => Array(N).fill(false)), F = [...Array(N)].map(() => Array(N).fill(false));
  const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [N - 4, 3], [3, N - 4]].forEach(([x, y]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < N && yy >= 0 && yy < N) set(xx, yy, d !== 2 && d !== 4); } });
  if (ver > 1) { const na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2, pos = [6]; for (let p = N - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    pos.forEach((a, i) => pos.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  const fmt = mask => { const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, g = i => ((b >>> i) & 1) === 1; // niveau M = 00
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(N - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, g(i)); set(8, N - 8, true); };
  fmt(0);
  if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) === 1, a = N - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bit); set(c, a, bit); } }
  let bi = 0;
  for (let right = N - 1; right >= 1; right -= 2) { if (right === 6) right = 5;
    for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - v : v;
      if (!F[y][x] && bi < cw.length * 8) { M[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1; bi++; } } }
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const apply = m => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MASK[m](x, y)) M[y][x] = !M[y][x]; };
  const penalty = () => { let p = 0, dark = 0;
    for (let a = 0; a < 2; a++) for (let i = 0; i < N; i++) { let run = 1; for (let j = 1; j <= N; j++) { const cur = j < N && (a ? M[j][i] : M[i][j]), prev = a ? M[j - 1][i] : M[i][j - 1]; if (j < N && cur === prev) run++; else { if (run >= 5) p += run - 2; run = 1; } } }
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
    M.forEach(r => r.forEach(c => { if (c) dark++; })); return p + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10; };
  let best = 0, bp = Infinity; for (let m = 0; m < 8; m++) { apply(m); fmt(m); const p = penalty(); if (p < bp) { bp = p; best = m; } apply(m); }
  apply(best); fmt(best);
  let d = ""; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (M[y][x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg class="fr-qr" viewBox="0 0 ${N + 8} ${N + 8}" role="img" aria-label="QR code de ton lien d'invitation" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
