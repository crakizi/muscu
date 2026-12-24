// ===================== COMPLÉMENTS (Nutrition, nuit du 19/12, décision de Vuthy : Q56 A · Q57 B modifié · rappel créatine) =====================
// Fonction « Pro » : le Pro n'existe pas encore, un interrupteur « Pro (essai) » caché en bas du Profil l'allume (éteint au départ).
// Sans lui, rien n'est visible nulle part (ni ligne dans le journal, ni réglage, ni carte de fin de séance).
// Avec lui : Profil › Profil nutrition › « Compléments PRO » : « Suivre mes compléments » (éteint au départ) et la liste réglable
// (exemples prêts : créatine, whey, vitamine D, oméga-3, magnésium, multivitamine, « Autre »). Aucun conseil de dose ni avis santé.
// Journal (Q57, demande de Vuthy) : une ligne « 💊 Mes compléments » avec un seul bouton « Tout pris ✓ » ; le détail replié s'ouvre
// et chaque case reste modifiable (pris / pas pris, un par un). Tout pris : la ligne devient petite « 💊 Compléments ✓ ».
// La whey cochée est une vraie entrée du journal (comptée dans les protéines et les kcal), effacée si on la décoche ; dose ½ / 1 / ×2.
// Créatine, vitamines… : une case du jour à 0 kcal, aussi les jours sans séance.
// Rappel créatine : petite carte sur la page Séance après une séance terminée aujourd'hui, si la créatine est dans la liste avec
// « Me le rappeler après la séance » et pas encore cochée ; « Oui ✓ » coche la même case que le journal. Pas de notification.
// Données : profile.proTrial (interrupteur), profile.supp = { on, list: [{ id, kind, name, dose?, remind? }] } (réglages nutrition,
// hors ligne, synchronisés) ; par jour : d.supp = { id: 1 } (cases cochées), d.suLater = 1 (« Plus tard » de la carte), et la whey
// = une entrée du journal marquée « suppOf: id ». « Copier un jour » ne copie pas les compléments (la liste revient vide chaque jour).
// Fonctions seulement (pas de const en haut) : le 1er dessin de l'app (actions.js) passe avant ce fichier.

// exemples prêts : [genre, nom, dose de départ (g, seulement créatine et whey)]
var SU_EX = [["creat", "Créatine", 5], ["whey", "Whey", 30], ["vitd", "Vitamine D", 0], ["omega3", "Oméga-3", 0], ["magn", "Magnésium", 0], ["multi", "Multivitamine", 0]];
var SU_MULTS = [[0.5, "½"], [1, "1 dose"], [2, "×2"]];

function proOn() { return !!(Store.get("profile", {}) || {}).proTrial; }
function proSet(on) { Store.set("profile", Object.assign(clone(Store.get("profile", {}) || {}) || {}, { proTrial: !!on })); return true; }
function suCfg() {
  const o = (Store.get("profile", {}) || {}).supp;
  return o && typeof o === "object" ? { on: !!o.on, list: (Array.isArray(o.list) ? o.list : []).filter(x => x && x.id && x.name) } : { on: false, list: [] };
}
function suSetCfg(fn) { const pr = clone(Store.get("profile", {}) || {}) || {}, o = suCfg(); fn(o); pr.supp = { on: !!o.on, list: o.list }; Store.set("profile", pr); return true; }
function suOn() { return proOn() && suCfg().on; }
function suItem(id) { return suCfg().list.find(x => x.id === id) || null; }
// valeurs de la whey : l'aliment « Whey protéine » de l'app (data.js), pour 100 g
function suWhey100() { const f = (typeof FOODS_BASE !== "undefined" ? FOODS_BASE : []).find(x => x.name === "Whey protéine"); return Object.assign({}, f ? f.per100 : { kcal: 380, p: 78, c: 7, f: 5, fib: 0 }); }
function suDose(it) { const d = +it.dose; return d > 0 ? d : it.kind === "whey" ? 30 : it.kind === "creat" ? 5 : 0; }
function suFmt(n) { return String(Math.round(n * 10) / 10).replace(".", ","); }
// « Copier un jour », favoris : sans la whey cochée (les compléments se cochent chaque jour)
function suCopyable(es) { return (es || []).filter(e => !e.suppOf); }

// ---------- un jour ----------
function suWheyEntry(d, id) { return (d.entries || []).find(e => e.suppOf === id) || null; }
function suIsDone(d, it) { return it.kind === "whey" ? !!suWheyEntry(d, it.id) : !!(d.supp && d.supp[it.id]); }
// coche / décoche dans une copie du jour (mult : ½, 1 ou 2 doses de whey)
function suApply(d, it, on, mult) {
  d.entries = d.entries || []; d.acts = d.acts || [];
  if (it.kind === "whey") {
    const e = suWheyEntry(d, it.id);
    if (!on) { d.entries = d.entries.filter(x => x.suppOf !== it.id); return; }
    const g = suDose(it) * (mult || (e ? e.g / suDose(it) : 1)), per = e && e.per100 ? e.per100 : suWhey100();
    if (e) { e.g = Math.round(g * 10) / 10; e.n = scaleNutr(per, e.g); }
    else d.entries.push(Object.assign(makeEntry({ name: it.name, per100: per, src: "complement" }, g, ""), { g: Math.round(g * 10) / 10, suppOf: it.id }));
  } else { d.supp = Object.assign({}, d.supp || {}); if (on) d.supp[it.id] = 1; else delete d.supp[it.id]; }
}
function suTick(k, id, on, mult) {
  const it = suItem(id); if (!it || !k || k > todayKey()) return false;
  const d = clone(day(k)); suApply(d, it, !!on, mult); saveDay(k, d); return true;
}
// « Tout pris ✓ » : coche tout ce qui ne l'est pas (la whey à 1 dose)
function suAll(k) {
  if (!k || k > todayKey()) return false; const d = clone(day(k)); let n = 0;
  suCfg().list.forEach(it => { if (!suIsDone(d, it)) { suApply(d, it, true, 1); n++; } });
  if (n) saveDay(k, d); return n > 0;
}
// état du jour (journal web et iPhone) ; null si la fonction est éteinte, jour à venir ou liste vide
// « Vitamine D » → « vitamine D » au milieu de la liste ; un sigle (« BCAA », « D3 ») garde ses majuscules (relecture du 19/12)
function suLow(x) { const w = String(x).split(/\s/)[0], r = w.slice(1); return /\p{Ll}/u.test(r) && r === r.toLowerCase() ? x.charAt(0).toLowerCase() + x.slice(1) : x; }
function suDay(k) {
  k = k || todayKey(); if (!suOn() || k > todayKey()) return null;
  const L = suCfg().list; if (!L.length) return null; const d = day(k);
  const items = L.map(it => {
    const done = suIsDone(d, it), o = { id: it.id, kind: it.kind, name: it.name, done, sub: "" };
    if (it.kind === "whey") {
      const e = suWheyEntry(d, it.id), g = e ? e.g : suDose(it), n = e ? e.n : scaleNutr(suWhey100(), g);
      Object.assign(o, { mult: e ? Math.round(e.g / suDose(it) * 2) / 2 : 1, kcal: r0(n.kcal), p: r0(n.p), sub: `${suFmt(g)} g · +${r0(n.p)} g prot.` });
    } else if (it.kind === "creat") o.sub = `${suFmt(suDose(it))} g`;
    return o;
  });
  const nDone = items.filter(x => x.done).length, nm = items.map(x => x.name);
  return { k, items, n: items.length, nDone, all: nDone === items.length,
    names: nm.map((x, i) => i ? suLow(x) : x).join(", "),
    title: "Mes compléments", allBtn: "Tout pris ✓", doneTitle: "Compléments ✓" };
}

// ---------- réglages (Profil nutrition) ----------
function suState() {
  const C = suCfg();
  return { pro: proOn(), on: C.on,
    list: C.list.map(it => ({ id: it.id, kind: it.kind, name: it.name, dose: it.kind === "creat" || it.kind === "whey" ? suDose(it) : null, remind: it.kind === "creat" ? it.remind !== false : null, sub: suSub(it) })),
    ex: SU_EX.filter(([k]) => !C.list.some(x => x.kind === k)).map(([k, n]) => ({ kind: k, name: n })),
    note: "C'est toi qui choisis ce que tu prends et combien : l'app ne donne aucun conseil de dose." };
}
function suSub(it) {
  if (it.kind === "whey") { const g = suDose(it); return `${suFmt(g)} g · ${r0(scaleNutr(suWhey100(), g).p)} g de protéines comptées`; }
  if (it.kind === "creat") return `${suFmt(suDose(it))} g · chaque jour${it.remind !== false ? " · rappel après la séance" : ""}`;
  return "chaque jour";
}
// o : { on } | { add: genre, name? } | { del: id } | { id, dose?, remind?, name? }
function suSave(o) {
  if (!o || typeof o !== "object") return false;
  if ("on" in o && !("id" in o)) return suSetCfg(C => { C.on = !!o.on; });
  if (o.add) {
    const ex = SU_EX.find(x => x[0] === o.add), name = String(o.name || (ex ? ex[1] : "")).trim().slice(0, 40); if (!name) return false;
    return suSetCfg(C => {
      if (ex && C.list.some(x => x.kind === ex[0])) return;
      const it = { id: ex ? ex[0] : "a" + uid(), kind: ex ? ex[0] : "autre", name };
      if (ex && ex[2]) it.dose = ex[2]; if (it.kind === "creat") it.remind = true;
      C.list.push(it);
    });
  }
  if (o.del) return suSetCfg(C => { C.list = C.list.filter(x => x.id !== o.del); });
  if (o.id) return suSetCfg(C => { const it = C.list.find(x => x.id === o.id); if (!it) return;
    if ("dose" in o) { const v = parseFloat(String(o.dose).replace(",", ".")); if (v > 0 && v <= 500) it.dose = Math.round(v * 10) / 10; }
    if ("remind" in o) it.remind = !!o.remind;
    if ("name" in o && it.kind === "autre") { const n = String(o.name || "").trim().slice(0, 40); if (n) it.name = n; } });
  return false;
}

// ---------- rappel créatine (page Séance, après une séance terminée aujourd'hui) ----------
function suCreatAsk() {
  if (!suOn()) return null; const it = suCfg().list.find(x => x.kind === "creat"); if (!it || it.remind === false) return null;
  const T0 = todayKey(), d = day(T0); if (suIsDone(d, it) || d.suLater) return null;
  const done = (typeof workouts === "function" ? workouts() : []).some(w => !w.live && w.end && w.start && dateKey(new Date(w.start)) === T0);
  return done ? { id: it.id, title: `💊 ${it.name} prise aujourd'hui ?`, ok: "Oui ✓", later: "Plus tard" } : null;
}
function suCreatAnswer(a) {
  const A = suCreatAsk(); if (!A) return false; const T0 = todayKey();
  if (a === "ok") return suTick(T0, A.id, true);
  const d = clone(day(T0)); d.entries = d.entries || []; d.acts = d.acts || []; d.suLater = 1; saveDay(T0, d); return true;
}

// ---------- web ----------
function suJournalHTML(k) {
  const D = suDay(k); if (!D) return ""; const open = S.suOpen === k;
  if (D.all && !open) return `<button class="suline sudone" data-act="suOpen" aria-expanded="false">💊 ${D.doneTitle}<span class="mut">›</span></button>`;
  const rows = !open ? "" : `<div class="suitems">${D.items.map(x => `<div class="suit"><button class="suck" role="checkbox" aria-checked="${x.done}" data-act="suTog" data-v="${esc(x.id)}"><span class="finck${x.done ? " on" : ""}" aria-hidden="true">${x.done ? MS_COCHE : ""}</span><span class="grow">${esc(x.name)}${x.sub ? ` <span class="xs mut">${esc(x.sub)}</span>` : ""}</span></button>
      ${x.kind === "whey" ? `<div class="chips sumult">${SU_MULTS.map(([m, l]) => `<button class="chip ${x.done && x.mult === m ? "on" : ""}" data-act="suMult" data-v="${esc(x.id)}" data-m="${m}" aria-pressed="${x.done && x.mult === m}">${l}</button>`).join("")}</div>` : ""}</div>`).join("")}</div>`;
  return `<div class="card sucard"><div class="row between" style="gap:8px"><button class="suhead grow" data-act="suOpen" aria-expanded="${open}"><b>💊 ${D.title}</b><span class="xs mut">${D.nDone && !D.all ? `${D.nDone} sur ${D.n} · ` : ""}${esc(D.names)} ${open ? "⌃" : "›"}</span></button>
    ${D.all ? `<span class="suok b">✓</span>` : `<button class="small" data-act="suAll">${D.allBtn}</button>`}</div>${rows}</div>`;
}
function suProfileCard() {
  if (!proOn()) return ""; const s = suState(), ed = S.suEdit;
  const row = it => { const op = ed === it.id;
    return `<div class="surow"><button class="suprow" data-act="suEdit" data-v="${esc(it.id)}" aria-expanded="${op}"><span class="grow"><span class="sm b">${esc(it.name)}</span><span class="xs mut" style="display:block">${esc(it.sub)}</span></span><span class="mut">${op ? "⌃" : "›"}</span></button>
      ${op ? `<div class="suedit">${it.dose != null ? `<label class="xs mut" for="suDose">Dose (g)${it.kind === "whey" ? " · = 1 dose, ½ ou ×2 dans le journal" : ""}</label><input id="suDose" data-input="suDose" data-v="${esc(it.id)}" type="number" inputmode="decimal" min="0" step="0.5" value="${esc(it.dose)}">` : ""}
        ${it.remind != null ? `<label class="row" style="gap:10px;margin-top:10px"><input type="checkbox" data-act="suRemind" data-v="${esc(it.id)}" ${it.remind ? "checked" : ""} style="width:22px;height:22px"><span class="sm">Me le rappeler après la séance</span></label>` : ""}
        <button class="ghost small" style="margin-top:8px" data-act="suDel" data-v="${esc(it.id)}">Retirer de ma liste</button></div>` : ""}</div>`; };
  const add = !s.on ? "" : S.suAdd ? `<div class="suadd"><div class="chips">${s.ex.map(x => `<button class="chip" data-act="suAddGo" data-v="${x.kind}">＋ ${esc(x.name)}</button>`).join("")}</div>
      <div class="row" style="gap:8px;margin-top:8px"><input id="suOther" placeholder="Autre (ex : zinc)" autocomplete="off" maxlength="40"><button class="sec small" data-act="suAddOther">Ajouter</button></div></div>`
    : `<button class="ghost small suaddb" data-act="suAddOpen">＋ Ajouter un complément</button>`;
  return `<div class="card sucfg"><h2>Compléments <span class="supro">PRO</span></h2>
    <label class="row" style="gap:10px"><input type="checkbox" data-act="suOnTog" ${s.on ? "checked" : ""} style="width:22px;height:22px"><span class="sm">Suivre mes compléments</span></label>
    ${s.on ? `${s.list.map(row).join("")}${add}<p class="xs mut" style="margin:8px 0 0">${esc(s.note)} La whey cochée compte dans tes protéines ; le reste compte 0 kcal.</p>`
      : `<p class="xs mut" style="margin:6px 0 0">Une ligne dans le journal pour cocher ce que tu prends chaque jour. La whey compte dans tes protéines.</p>`}</div>`;
}
function suCreatHTML() {
  const A = suCreatAsk(); if (!A) return "";
  return `<div class="sucreat" role="group" aria-label="Rappel des compléments"><b>${esc(A.title)}</b><div class="row" style="gap:8px;margin-top:10px"><button class="grow" data-act="suCreatOk">${A.ok}</button><button class="sec grow" data-act="suCreatLater">${A.later}</button></div></div>`;
}
function proRowHTML() {
  return `<div class="prorow"><label class="row" style="gap:8px"><input type="checkbox" data-act="proTog" ${proOn() ? "checked" : ""}><span>Pro (essai)</span></label></div>`;
}
Object.assign(ACT, {
  suOpen: () => { S.suOpen = S.suOpen === S.day ? null : S.day; render(); },
  suAll: () => { if (suAll(S.day)) { toast("Compléments cochés ✓"); S.suOpen = null; } render(); },
  suTog: el => { const D = suDay(S.day), x = D && D.items.find(i => i.id === el.dataset.v); if (x) suTick(S.day, x.id, !x.done, 1); render(); },
  suMult: el => { suTick(S.day, el.dataset.v, true, +el.dataset.m); render(); },
  suEdit: el => { S.suEdit = S.suEdit === el.dataset.v ? null : el.dataset.v; render(); },
  suDel: el => { suSave({ del: el.dataset.v }); S.suEdit = null; render(); },
  suAddOpen: () => { S.suAdd = true; render(); },
  suAddGo: el => { suSave({ add: el.dataset.v }); S.suAdd = false; render(); },
  suAddOther: () => { const v = ($("#suOther")?.value || "").trim(); if (!v) return; suSave({ add: "autre", name: v }); S.suAdd = false; render(); },
  suOnTog: el => { suSave({ on: el.checked }); render(); },
  suRemind: el => { suSave({ id: el.dataset.v, remind: el.checked }); render(); },
  proTog: el => { proSet(el.checked); render(); },
  suCreatOk: () => { const it = suCfg().list.find(x => x.kind === "creat"); if (suCreatAnswer("ok")) toast(`${it ? it.name : "Créatine"} cochée ✓`); render(); },
  suCreatLater: () => { suCreatAnswer("later"); render(); },
});
document.addEventListener("change", ev => { const el = ev.target; if (el && el.dataset && el.dataset.input === "suDose") { suSave({ id: el.dataset.v, dose: el.value }); render(); } });

// ---------- accroches ----------
// Profil : « Pro (essai) » tout en bas, discret
(function () { const vp0 = viewProfile; viewProfile = function () { return vp0.apply(this, arguments) + proRowHTML(); }; })();
