// ===================== AMIS : TOUT CE QUI VIENT D'UN AUTRE COMPTE EST FILTRÉ ICI (24/12/2026) =====================
// Un compte peut envoyer n'importe quoi au serveur, sans passer par l'app. Règle : liste blanche. On ne recopie que les champs connus, au bon
// type, dans des bornes réalistes ; tout le reste disparaît. Une seule porte : frCall() (friends.js) passe chaque réponse du serveur par
// frClean(fonction, réponse), et l'affichage de mes publications passe par frPay (elles peuvent venir d'une sauvegarde).
// L'affichage garde en plus esc() partout. Nouveau champ partagé = une ligne ici, sinon il n'arrive pas. Test : testamisfiltre.py.

// Adresse pour les signalements graves (décision du propriétaire du projet, 31/12) : FICTIVE pour l'instant, le domaine example.com est réservé
// et aucun message n'y arrive. Seul endroit du code où elle est écrite. À remplacer par une vraie adresse lue par quelqu'un avant d'ouvrir Amis :
// build.py refuse AMIS_OPEN=1 tant qu'elle est fictive.
const FR_CONTACT = "contact@example.com";
const FR_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FR_BADKEY = { __proto__: null, prototype: 1, constructor: 1, hasOwnProperty: 1, toString: 1, valueOf: 1 };
const FR_N = { kcal: [0, 20000], p: [0, 2000], c: [0, 3000], f: [0, 2000] }; // valeurs d'un repas ou d'une journée
const FR_100 = { kcal: 900, p: 100, c: 100, f: 100, fib: 100, sugar: 100, satfat: 100, salt: 100 }; // pour 100 g : jamais plus

// texte : une ligne (ou plusieurs si ml), sans caractère de contrôle, invisible ou qui retourne le texte ; l'attache des emojis (U+200D) reste
function frTx(v, n, ml) {
  if (typeof v !== "string" && typeof v !== "number") return ""; let s = String(v).slice(0, (n || 200) * 4);
  s = s.replace(/[\u00ad\u061c\u180e\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]|[\u{e0000}-\u{e007f}]/gu, "").replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, " ");
  s = ml ? s.replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  const a = Array.from(s.trim()); return a.length > (n || 200) ? a.slice(0, (n || 200) - 1).join("") + "…" : a.join("");
}
function frNb(v, lo, hi, dec) { // nombre dans les bornes, sinon null
  if (typeof v !== "number" && typeof v !== "string" || v === "") return null; v = +v; if (!isFinite(v) || v < lo || v > hi) return null; const k = 10 ** (dec == null ? 2 : dec); return Math.round(v * k) / k;
}
const frObj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const frArr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const frU = v => typeof v === "string" && FR_UUID.test(v) ? v.toLowerCase() : null;
const frExId = v => typeof v === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(v) && !(v in FR_BADKEY) && v !== "__proto__" ? v : null;
const frKey = (v, n) => { const s = frTx(v, n || 60); return s && !(s in FR_BADKEY) && s !== "__proto__" ? s : ""; }; // nom qui sert de clé (séance)
const frMt = v => Object.prototype.hasOwnProperty.call(MT_LABEL, v) ? v : "wr";
const frEqId = v => typeof v === "string" && /^[a-z0-9_]{1,24}$/.test(v) ? v : "autre";
const frMus = v => frArr(v, 12).filter(m => typeof m === "string" && Object.prototype.hasOwnProperty.call(MUSCLES, m));
const frIso = v => { const t = typeof v === "string" ? Date.parse(v) : NaN; return isFinite(t) && t > 1.4e12 ? new Date(Math.min(t, Date.now())).toISOString() : null; };
const frMs = v => frNb(v, 1.4e12, Date.now() + 864e5, 0);
// champs gardés seulement s'ils sont valables (absent = absent : « charges masquées » reste vrai)
function frPut(o, src, spec) { Object.entries(spec).forEach(([k, [lo, hi, d]]) => { const v = src[k] == null ? null : frNb(src[k], lo, hi, d); if (v != null) o[k] = v; }); return o; }
const FR_SET = { w: [0, 1500], r: [0, 1000, 0], sec: [0, 86400, 0], km: [0, 1000] };
const frSer = v => frPut({}, frObj(v), FR_SET);
const frPer100 = v => { const o = frObj(v), r = {}; Object.keys(FR_100).forEach(k => { r[k] = frNb(o[k], 0, FR_100[k]) || 0; }); return r; };
const frFood = x => { x = frObj(x); const name = frTx(x.name, 120), g = frNb(x.g, 0, 5000, 1); if (!name || !g) return null; return { name, brand: frTx(x.brand, 80), g, per100: frPer100(x.per100), unit: frNb(x.unit, 0.1, 5000, 1) }; };

// ---------- le contenu d'une publication, par type ----------
const FR_PAY = {
  workout(P) {
    const o = { name: frKey(P.name) || "Séance", dur: frNb(P.dur, 0, 1440, 0) || 0, sets: frNb(P.sets, 0, 500, 0) || 0, streak: frNb(P.streak, 0, 520, 0) || 0, start: frMs(P.start) || 0, end: frMs(P.end) || 0, loads: P.loads !== false };
    o.ex = frArr(P.ex, 60).map(frObj).map(e => { const id = frExId(e.id); return id && frPut({ id, name: frTx(e.name, 120) || id, eq: frEqId(e.eq), mt: frMt(e.mt), n: frNb(e.n, 0, 100, 0) || 0, best: frSer(e.best) }, e, { one: [0, 1500], e1: [0, 2000] }); }).filter(Boolean);
    o.recs = frArr(P.recs, 60).map(frObj).map(r => { const exId = frExId(r.exId); return exId && frPut({ exId, name: frTx(r.name, 120) || exId, type: frRecT(r.type), mt: frMt(r.mt) }, r, Object.assign({ prev: [0, 1500] }, FR_SET)); }).filter(Boolean);
    o.muscles = frArr(P.muscles, 12).map(m => frTx(m, 40)).filter(Boolean); return frPut(o, P, { vol: [0, 1e6, 0] });
  },
  record(P) {
    const exId = frExId(P.exId); if (!exId) return null;
    return frPut({ exId, name: frTx(P.name, 120) || exId, eq: frEqId(P.eq), mt: frMt(P.mt), type: frRecT(P.type), wid: frExId(P.wid) || "", date: frMs(P.date) || 0 }, P, Object.assign({ e1rm: [0, 2000], prev: [0, 1500] }, FR_SET));
  },
  program(P) {
    const sessions = {}; Object.entries(frObj(P.sessions)).slice(0, 14).forEach(([n, t]) => { const k = frKey(n); t = frObj(t); if (!k || sessions[k]) return;
      const ex = [...new Set(frArr(t.ex, 40).map(frExId).filter(Boolean))], T = { warmup: t.warmup !== false, ex };
      const by = (q, f) => { const s = frObj(t[q]), r = {}; ex.forEach(id => { const v = Object.prototype.hasOwnProperty.call(s, id) ? f(s[id]) : null; if (v != null) r[id] = v; }); if (Object.keys(r).length) T[q] = r; };
      const reps = v => { const a = frNb(frArr(v, 2)[0], 1, 1000, 0), b = frNb(frArr(v, 2)[1], 1, 1000, 0); return a && b && a <= b ? [a, b] : null; };
      by("sets", v => frNb(v, 1, 20, 0)); by("reps", reps); by("rest", v => frNb(v, 0, 1800, 0)); by("ss", v => typeof v === "string" && /^[A-Z]$/.test(v) ? v : null);
      by("plan", v => { const L = frArr(v, 20).map(z => { z = frObj(z); const r = reps(z.r); return r && { r, t: ["n", "w", "d"].includes(z.t) ? z.t : "n" }; }).filter(Boolean); return L.length ? L : null; });
      sessions[k] = T; });
    if (!Object.keys(sessions).length) return null;
    const custom = {}; Object.entries(frObj(P.custom)).slice(0, 80).forEach(([i, c]) => { const id = frExId(i); c = frObj(c); const name = frTx(c.name, 120); if (id && name) custom[id] = { name, cat: frTx(c.cat, 40) || "Mes exercices", prim: frMus(c.prim), sec: frMus(c.sec), eq: frEqId(c.eq), mt: frMt(c.mt) }; });
    return { name: frKey(P.name) || "Programme", sessions, custom };
  },
  recipe(P) { return { name: frTx(P.name, 120) || "Recette", portions: frNb(P.portions, 1, 100, 1) || 1, cookedG: frNb(P.cookedG, 1, 50000, 0), ings: frArr(P.ings, 80).map(frFood).filter(Boolean) }; },
  meal(P) { const items = frArr(P.items, 60).map(frFood).filter(Boolean); return items.length ? { meal: MEALS.includes(P.meal) ? P.meal : "", items } : null; },
  diet(P) {
    const days = frArr(P.days, 14).map(frObj).map((d, i) => ({ day: frTx(d.day, 30) || `Jour ${i + 1}`, meals: frArr(d.meals, 10).map(frObj).map(m => {
      const o = { meal: frTx(m.meal, 40), name: frTx(m.name, 120) || "Repas", steps: frTx(m.steps, 3000, true), ingredients: frArr(m.ingredients, 40).map(frObj).map(x => ({ name: frTx(x.name, 120), g: frNb(x.g, 0, 5000, 1) || 0 })).filter(x => x.name) };
      Object.keys(FR_N).forEach(k => { o[k] = frNb(m[k], FR_N[k][0], FR_N[k][1], 1) || 0; }); return frPut(o, m, { prep_min: [0, 1440, 0] }); }) })).filter(d => d.meals.length);
    if (!days.length) return null;
    const shopping = frArr(P.shopping, 30).map(frObj).map(a => ({ aisle: frTx(a.aisle, 60), items: frArr(a.items, 100).map(frObj).map(x => ({ name: frTx(x.name, 120), qty: frTx(x.qty, 40) })).filter(x => x.name) })).filter(a => a.items.length);
    return { days, shopping, kcal: days.reduce((t, d) => t + d.meals.reduce((x, m) => x + m.kcal, 0), 0) / days.length };
  }
};
const frRecT = v => Object.prototype.hasOwnProperty.call(REC_LABELS, v) ? v : "charge";
// contenu propre, ou null si la publication est inutilisable ; ne lève jamais d'erreur
function frPay(kind, payload) { try { return Object.prototype.hasOwnProperty.call(FR_PAY, kind) ? FR_PAY[kind](frObj(payload)) : null; } catch (e) { return null; } }

// ---------- les lignes du serveur ----------
const frEmo = v => FR_EMOJI.includes(v) || FR_EMOJI_MORE.includes(v) ? v : null;
const frReac = v => { const s = frObj(v), r = {}; FR_EMOJI.concat(FR_EMOJI_MORE).forEach(k => { const n = frNb(s[k], 0, 1e6, 0); if (n) r[k] = n; }); return r; };
const frWho = x => ({ pseudo: typeof x.pseudo === "string" && /^[a-z0-9._]{3,20}$/.test(x.pseudo) ? x.pseudo : "", name: frTx(x.name, 40) });
const FR_ROW = {
  person(x) { const id = frU(x.user_id); return id && Object.assign({ user_id: id }, frWho(x), { city: frTx(x.city, 60), mutual: frNb(x.mutual, 0, 1e5, 0) || 0, status: ["friends", "received", "sent", "none", "blocked", "accepted", "pending"].includes(x.status) ? x.status : null,
    why: ["contact", "mutual"].includes(x.why) ? x.why : "", last_active: frIso(x.last_active), since: frIso(x.since) }); },
  post(x, ici) { const cut = (ici && x.cut === true) || !!(x.payload && typeof x.payload === "object" && x.payload._cut === true); // cut : sans son contenu (gardée hors ligne, ou très grosse dans le fil : lue à l'ouverture)
    const id = frU(x.id), owner = frU(x.owner), payload = id && owner && Object.prototype.hasOwnProperty.call(FR_KIND, x.kind) ? (cut ? {} : frPay(x.kind, x.payload)) : null; if (!payload) return null;
    const at = frIso(x.created_at) || new Date(0).toISOString();
    return Object.assign({ id, owner }, frWho(x), { kind: x.kind, section: FR_KIND[x.kind][1], ref: frTx(x.ref, 200), title: frTx(x.title, 120), summary: frTx(x.summary, 200), payload,
      photo: x.photo === `${owner}/${id}.jpg` ? x.photo : null, photos: x.photo === `${owner}/${id}.jpg` ? [...new Set(frArr(x.photos, 3).filter(v => ["", "-2", "-3"].some(n => v === `${owner}/${id}${n}.jpg`)))] : [], created_at: at, updated_at: frIso(x.updated_at) || at, reactions: frReac(x.reactions), my_reaction: frEmo(x.my_reaction), comments: frNb(x.comments, 0, 1e6, 0) || 0 }, cut ? { cut: true } : {}); },
  comment(x) { const id = frU(x.id); return id && Object.assign({ id, parent_id: frU(x.parent_id), user_id: frU(x.user_id) }, frWho(x), { body: frTx(x.body, 1000, true), created_at: frIso(x.created_at), mine: x.mine === true, can_delete: x.can_delete === true, reactions: frReac(x.reactions), my_reaction: frEmo(x.my_reaction) }); },
  note(x) { const id = frU(x.id); return id && ["request", "accept", "reaction", "comment", "reply", "nudge", "defi", "defi_ok", "g_inv", "g_meet", "g_defi", "g_say", "meal", "did", "cooked"].includes(x.kind) ? Object.assign({ id, kind: x.kind, actor: frU(x.actor) }, frWho(x), { share_id: frU(x.share_id), title: frTx(x.title, 120), comment_id: frU(x.comment_id), emoji: frEmo(x.emoji), read: x.read === true, created_at: frIso(x.created_at), group_id: frU(x.group_id), group_name: frTx(x.group_name, 40) }) : null; },
  me(x) { const p = FR_ROW.person(x); if (!p) return null; const prefs = {}; Object.entries(frObj(x.prefs)).slice(0, 30).forEach(([k, v]) => { if (typeof v === "boolean" && /^[a-z_]{1,30}$/i.test(k) && !(k in FR_BADKEY)) prefs[k] = v; }); return { user_id: p.user_id, pseudo: p.pseudo, name: p.name, city: p.city, code: typeof x.code === "string" && /^[A-Z0-9]{4,16}$/.test(x.code) ? x.code : "", prefs }; }
};
// lot 3 (30/12) : classement de la semaine, défis à deux, comparaison avec un ami (nombres seulement)
FR_ROW.board = x => { const id = frU(x.user_id); return id && Object.assign({ user_id: id }, frWho(x), { seances: frNb(x.seances, 0, 70, 0) || 0, jours: frNb(x.jours, 0, 7, 0) || 0, me: x.me === true }); };
FR_ROW.defi = x => { const id = frU(x.id), other = frU(x.other); if (!id || !other || !["seances", "jours"].includes(x.kind) || !["pending", "active", "done", "cancelled"].includes(x.status)) return null;
  const days = frNb(x.days, 3, 31, 0) || 7; return Object.assign({ id, other }, frWho(x), { kind: x.kind, target: frNb(x.target, 2, 40, 0) || 2, days, starts: typeof x.starts === "string" && /^\d{4}-\d{2}-\d{2}(T00:00:00(\.000)?Z?)?$/.test(x.starts) ? x.starts.slice(0, 10) : null,
    status: x.status, mine: x.mine === true, my_n: frNb(x.my_n, 0, 400, 0) || 0, his_n: frNb(x.his_n, 0, 400, 0) || 0 }); };
FR_ROW.cmp = x => { const id = frU(x.user_id); return id && { user_id: id, seances: frNb(x.seances, 0, 400, 0) || 0, jours: frNb(x.jours, 0, 40, 0) || 0 }; };
// lot E du rangement (31/12) : les groupes. Les autres membres ne donnent que pseudo, prénom, un rôle, un nombre de séances, une réponse, un numéro de phrase
const frDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
const frFut = v => v === "infinity" ? "infinity" : typeof v === "string" && isFinite(Date.parse(v)) ? new Date(Date.parse(v)).toISOString() : null; // date à venir (code, sourdine)
const frGCol = v => frNb(v, 0, 7, 0) || 0;
FR_ROW.glist = x => { const id = frU(x.id); return id && ["admin", "member", "invited"].includes(x.role) ? { id, name: frTx(x.name, 40), color: frGCol(x.color), role: x.role, mute_until: frFut(x.mute_until), by: frTx(x.by, 40), n: frNb(x.n, 0, 50, 0) || 0 } : null; };
FR_ROW.gpeek = x => { const id = frU(x.id); return id && { id, name: frTx(x.name, 40), color: frGCol(x.color), by: frTx(x.by, 40), n: frNb(x.n, 0, 50, 0) || 0, in: x.in === true }; };
FR_ROW.gcode = x => typeof x.code === "string" && /^[A-HJ-NP-Z]{6}$/.test(x.code) ? { code: x.code, until: frFut(x.until) } : null;
FR_ROW.group = x => {
  const id = frU(x.id), g = frObj(x.group); if (!id) return null;
  const members = frArr(x.members, 60).map(m => { m = frObj(m); const u = frU(m.user_id); return u && ["admin", "member", "invited"].includes(m.role) ? Object.assign({ user_id: u }, frWho(m), { role: m.role, me: m.me === true, week: frNb(m.week, 0, 7, 0) || 0 }) : null; }).filter(Boolean);
  const mt = x.meet && typeof x.meet === "object" ? frObj(x.meet) : null, M = mt && frU(mt.id) && frDay(mt.day) && /^\d{2}:\d{2}$/.test(mt.at) ? { id: frU(mt.id), day: mt.day, at: mt.at, session: frTx(mt.session, 60), place: frTx(mt.place, 60), weekly: mt.weekly === true,
    answers: frArr(mt.answers, 60).map(a => { a = frObj(a); const u = frU(a.user_id); return u && ["yes", "maybe", "no"].includes(a.answer) ? { user_id: u, answer: a.answer } : null; }).filter(Boolean) } : null;
  const df = x.defi && typeof x.defi === "object" ? frObj(x.defi) : null, D = df && frU(df.id) && ["ensemble", "chacun3", "repas5", "plus"].includes(df.kind) && frDay(df.starts) ? { id: frU(df.id), kind: df.kind, target: frNb(df.target, 1, 200, 0) || 1, days: frNb(df.days, 7, 31, 0) || 7, starts: df.starts,
    people: frArr(df.people, 60).map(q => { q = frObj(q); const u = frU(q.user_id); return u && { user_id: u, ok: q.ok === true, n: frNb(q.n, 0, 62, 0) || 0 }; }).filter(Boolean) } : null;
  const says = frArr(x.says, 20).map(q => { q = frObj(q); const u = frU(q.user_id), k = frNb(q.k, 1, 6, 0); return k ? { user_id: u || null, k, at: frIso(q.at) } : null; /* sans auteur : un ancien membre */ }).filter(Boolean);
  return { id, role: x.role === "admin" ? "admin" : "member", group: { name: frTx(g.name, 40), color: frGCol(g.color), by: frTx(g.by, 40) }, mute_until: frFut(x.mute_until), members, meet: M, defi: D, says };
};
const FR_STR = { fr_stamp: /^[0-9a-f]{32}$/, fr_code_new: /^[A-HJ-NP-Z]{6}$/, fr_defi_new: FR_UUID, fr_group_new: FR_UUID, fr_group_join: FR_UUID, fr_group_meet: FR_UUID, fr_group_defi_new: FR_UUID }; // réponses d'un seul texte
const FR_OUTS = { fr_groups_mine: ["glist", 50], fr_group_get: ["group"], fr_group_code: ["gcode"], fr_group_peek: ["gpeek"], fr_board: ["board", 2001], fr_defis: ["defi", 100], fr_compare: ["cmp", 2], fr_me: ["me"], fr_save_profile: ["me"], fr_add: ["person"], fr_request: ["person"], fr_friends: ["person", 2000], fr_search: ["person", 100], fr_suggest: ["person", 100], fr_blocked: ["person", 2000], fr_feed: ["post", 100], fr_thread: ["comment", 2000], fr_inbox: ["note", 100], fr_meal_inbox: ["mealinv", 50], fr_pseudo_ideas: ["psidea", 3] };
// l'âge pour Amis (O6) : seulement oui / non, l'âge calculé, l'âge demandé, le jour d'ouverture
FR_ROW.age = x => ({ ok: x.ok === true, set: x.set === true, age: frNb(x.age, 0, 130, 0), min: frNb(x.min, 16, 21, 16) || 16, from: typeof x.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.from) ? x.from : null });
Object.assign(FR_OUTS, { fr_age_set: ["age"], fr_age_state: ["age"] });
// liste d'accès (essai du 31/12) : seulement oui / non
FR_ROW.acces = x => ({ ok: x.ok === true });
Object.assign(FR_OUTS, { fr_acces_state: ["acces"] });
// « On a mangé pareil » : une invitation reçue (le plat, ses valeurs pour 100 g, ma quantité, le jour, le moment du repas)
FR_ROW.mealinv = x => {
  const id = frU(x.id), from = frU(x.from), d = frObj(x.dish), p = frObj(d.per100), name = frTx(d.name, 80), g = frNb(x.g, 1, 3000, 0), meal = frNb(x.meal, 0, 4, 0);
  if (!id || !from || !name || !g || meal == null || !frDay(x.day)) return null;
  const per100 = {}; for (const k of ["kcal", "p", "c", "f"]) { const v = frNb(p[k], 0, FR_100[k], 1); if (v == null) return null; per100[k] = v; }
  return { id, from, day: x.day, meal, g, dish: { name, per100 }, created_at: frIso(x.created_at) };
};
FR_ROW.psidea = x => typeof x.p === "string" && /^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$/.test(x.p) ? { p: x.p } : null; // identifiant libre proposé
// la porte : réponse d'une fonction du serveur → réponse propre (fonction inconnue : rien ne passe, sauf oui/non et nombres)
function frClean(fn, v, ici) {
  if (Object.prototype.hasOwnProperty.call(FR_STR, fn)) return typeof v === "string" && FR_STR[fn].test(v) ? v : null;
  const d = Object.prototype.hasOwnProperty.call(FR_OUTS, fn) ? FR_OUTS[fn] : null;
  if (!d) return typeof v === "boolean" ? v : typeof v === "number" && isFinite(v) ? v : null;
  const row = x => { try { return FR_ROW[d[0]](frObj(x), ici === true); } catch (e) { return null; } };
  return d[1] ? frArr(v, d[1]).map(row).filter(Boolean) : v == null ? null : row(v);
}
