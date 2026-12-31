// ===================== LES PHOTOS ET LE PETIT MOT D'UNE SÉANCE (rangement, lot C, 31/12/2026) =====================
// Trois photos au plus et un petit mot, ajoutés à la fin (écran « Ta séance », finvue.js) ou depuis ⋯ d'une séance passée.
// Tout RESTE SUR L'APPAREIL (IndexedDB muscu_souv, un document par séance) : ni synchro, ni sauvegarde, ni envoi. Chaque photo est redessinée,
// donc ses infos cachées (lieu, date, appareil) sont perdues. Plus de place : on perd au pire la photo, jamais la séance, qui est ailleurs (Store).
// L'ancienne photo de la carte (cartephoto.js, muscu_couv) n'est ni copiée ni effacée : elle est montrée avec les autres (clé « couv »).
// Même moteur pour l'app iPhone et Android (SVX, tout en bas) : une seule écriture, un seul endroit.
const SVN = { db: null, m: {}, t: {}, w: {} }, SVN_MAX = 3, SVN_COTE = 1600, SVN_MOT = 200;
function svnDB() { return SVN.db || (SVN.db = new Promise((ok, ko) => { const r = indexedDB.open("muscu_souv", 1); r.onupgradeneeded = () => r.result.createObjectStore("s", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => { SVN.db = null; ko(r.error); }; })); }
const svnTx = (mode, f) => svnDB().then(db => new Promise((ok, ko) => { const tx = db.transaction("s", mode), r = f(tx.objectStore("s")); tx.oncomplete = () => ok(r && r.result); tx.onerror = tx.onabort = () => ko(tx.error || new Error("place")); }));
// lire puis écrire d'un seul geste : deux ajouts rapides ne s'écrasent pas, une lecture ratée n'efface rien
const svnEcrit = (id, f) => svnTx("readwrite", st => { const g = st.get(id); g.onsuccess = () => { const r = g.result || { id, note: "", ph: [] }; try { f(r); if (r.note || r.ph.length) st.put(r); else st.delete(id); } catch (e) { st.transaction.abort(); } }; });
const svnMod = (id, f) => svnEcrit(id, f).then(() => svnLoad(id));
async function svnLoad(id) {
  const [r, c] = await Promise.all([svnTx("readonly", st => st.get(id)).catch(() => null), cpTx("readonly", st => st.get(id)).catch(() => null)]), old = SVN.m[id];
  const br = svnBr()[id], note = SVN.t[id] ? old.note : br != null ? br : (r && r.note) || ""; // un mot en train d'être écrit n'est pas remplacé
  if (br != null && !SVN.t[id]) { (SVN.m[id] = SVN.m[id] || { ph: [] }).note = br; SVN.t[id] = setTimeout(() => svnFlush(id), 300); } // l'appli s'était fermée avant de le ranger
  return (SVN.m[id] = { note, ph: [...(c && c.src ? [{ k: "couv", src: c.src }] : []), ...((r && r.ph) || [])] });
}
// un fichier (ou une image déjà lue) → une copie réduite, sans infos cachées
function svnLire(file) {
  return new Promise((ok, ko) => {
    const im = new Image(), url = typeof file === "string" ? file : URL.createObjectURL(file), fin = () => { if (typeof file !== "string") URL.revokeObjectURL(url); };
    im.onerror = () => { fin(); ko(new Error("photo")); };
    im.onload = () => { try {
      const k = Math.min(1, SVN_COTE / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement("canvas"), w = cv.width = Math.max(1, Math.round(im.naturalWidth * k)), h = cv.height = Math.max(1, Math.round(im.naturalHeight * k)), c = cv.getContext("2d");
      c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.drawImage(im, 0, 0, w, h); fin(); ok(cv.toDataURL("image/jpeg", 0.82));
    } catch (e) { fin(); ko(e); } };
    im.src = url;
  });
}
let svnN = 0; const svnKey = () => `p${Date.now().toString(36)}${(svnN++).toString(36)}`;
// → { bad, trop, place } : photos illisibles, photos en trop, plus de place
async function svnAdd(id, files) {
  const R = { bad: 0, trop: 0, place: false }, libres = SVN_MAX - (await svnLoad(id)).ph.length; R.trop = Math.max(0, files.length - libres);
  for (const f of files.slice(0, Math.max(0, libres))) {
    let src; try { src = await svnLire(f); } catch (e) { R.bad++; continue; }
    try { await svnMod(id, r => { if (r.ph.length < SVN_MAX) r.ph.push({ k: svnKey(), src }); }); } catch (e) { R.place = true; break; }
  }
  return R;
}
// « ta séance est bien là » : seulement si elle est vraiment écrite (Store.full : sa dernière écriture a échoué)
const svnSay = R => (R.place ? (Store.full ? "Photo pas gardée : plus de place sur l’appareil." : "Photo pas gardée : plus de place sur l’appareil. Ta séance, elle, est bien là.") : R.bad ? "Cette photo n’a pas pu être lue. Essaie avec une autre." : R.trop ? "Trois photos au plus." : "");
// retirer ; rend de quoi remettre la photo au même endroit
async function svnDel(id, k) {
  if (k === "couv") { const c = await cpTx("readonly", st => st.get(id)); await cpDel(id); if (inExpo()) toNative({ type: "couvDel", id }); await svnLoad(id); return () => cpPut(c).then(() => svnLoad(id)); }
  let p = null, at = 0; await svnMod(id, r => { at = r.ph.findIndex(x => x.k === k); if (at >= 0) p = r.ph.splice(at, 1)[0]; }); return () => (p ? svnMod(id, r => { if (r.ph.length < SVN_MAX) r.ph.splice(at, 0, p); }) : Promise.resolve());
}
// le mot : écrit d'abord en brouillon à chaque lettre (localStorage, tout de suite, même si l'appli se ferme), puis rangé avec les photos
const SVN_BR = "muscu_snmot", svnBr = () => { try { const o = JSON.parse(localStorage.getItem(SVN_BR) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
function svnBrPut(id, txt) { const o = svnBr(); if (txt == null) delete o[id]; else o[id] = txt; try { if (Object.keys(o).length) localStorage.setItem(SVN_BR, JSON.stringify(o)); else localStorage.removeItem(SVN_BR); return true; } catch (e) { return false; } }
const svnMotNet = txt => String(txt || "").trim().slice(0, SVN_MOT);
function svnMotSave(id, txt) { const t = svnMotNet(txt), ok = svnBrPut(id, t); return svnEcrit(id, r => { r.note = t; }).then(() => { if (svnBr()[id] === t) svnBrPut(id, null); return svnLoad(id); }, e => { if (!ok) throw e; return SVN.m[id]; }); }
// ---------- effacer pour de bon ----------
// Les séances encore là, dans tous les comptes de l'appareil, lues sur le disque (et dans la page, sauf si son compte s'efface). null : une
// lecture a raté, on ne sait pas ; alors on garde les photos.
function svnLa(sansPage) {
  const L = new Set(), prend = d => Object.keys(d || {}).forEach(k => { if (d[k] != null) L.add(k); });
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^muscu_v1(@|$)/.test(k)) prend(JSON.parse(localStorage.getItem(k) || "{}")); } } catch (e) { return null; }
  if (!sansPage) prend(Store.docs); return L;
}
// photos, mot et ancienne photo de carte d'une séance ; vrai si c'est fait
async function svnEfface(id) {
  clearTimeout(SVN.t[id]); delete SVN.t[id]; delete SVN.m[id]; svnBrPut(id, null); if (inExpo()) toNative({ type: "couvDel", id });
  try { await svnTx("readwrite", st => st.delete(id)); CP.m[id] = null; await cpTx("readwrite", st => st.delete(id)); return true; } catch (e) { return false; }
}
// « Supprimer mon compte » en effaçant aussi l'appareil : tout part, même les photos de séances supprimées avant (elles ne sont plus dans les données).
// Seules restent celles d'un autre compte du même appareil.
async function svnOublie(ids) {
  const la = svnLa(true), cles = f => f("readonly", st => st.getAllKeys()).catch(() => []), tout = la ? [...(await cles(svnTx)), ...(await cles(cpTx)), ...Object.keys(svnBr())] : [];
  for (const id of new Set([...ids, ...tout])) if (!la || !la.has(id)) await svnEfface(id);
  if (la && inExpo()) toNative({ type: "couvWipe", keep: [...la].filter(id => id.startsWith("w-")) }); try { localStorage.removeItem(SVN_SUP); } catch (e) {}
}
// Séance supprimée : ses photos partent quand « Annuler » n'est plus possible (après le délai, ou à l'ouverture suivante). On note l'identifiant
// et l'heure ; à ce moment-là, si la séance existe encore quelque part (« Annuler », autre compte, suppression pas écrite), rien n'est effacé.
const SVN_SUP = "muscu_sndel", SVN_SUPMS = 10000, svnSupGet = () => { try { const o = JSON.parse(localStorage.getItem(SVN_SUP) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
function svnSupPut(o) { try { if (Object.keys(o).length) localStorage.setItem(SVN_SUP, JSON.stringify(o)); else localStorage.removeItem(SVN_SUP); } catch (e) {} }
let svnSupT = 0;
function svnSuppr(id, ms) { if (!String(id).startsWith("w-")) return; const o = svnSupGet(); o[id] = Date.now() + (ms || SVN_SUPMS); svnSupPut(o); svnSupArm(); }
function svnSupArm(min) { clearTimeout(svnSupT); const L = Object.values(svnSupGet()); if (L.length) svnSupT = setTimeout(svnPurge, Math.min(864e5, Math.max(min || 0, Math.min(...L) - Date.now()) + 50)); }
async function svnPurge() {
  if (mfUndoFn) return svnSupArm(1000); // un « Annuler » est encore à l'écran
  const la = svnLa(); if (!la || Store.full) return; // réessayé à la prochaine ouverture
  const now = Date.now(); for (const [id, t] of Object.entries(svnSupGet())) if (t <= now && (la.has(id) || (await svnEfface(id)))) { const o = svnSupGet(); if (o[id] === t) { delete o[id]; svnSupPut(o); } }
  svnSupArm(60000);
}
{ const d0 = Store.del; Store.del = function (id) { const r = d0.apply(this, arguments); svnSuppr(id); return r; }; }
setTimeout(() => svnSupArm(), 1500);
function svnMot(id, txt) { svnBrPut(id, svnMotNet(txt)); (SVN.m[id] = SVN.m[id] || { note: "", ph: [] }).note = String(txt || "").slice(0, SVN_MOT); clearTimeout(SVN.t[id]); SVN.t[id] = setTimeout(() => svnFlush(id), 300); }
function svnFlush(id) {
  if (!SVN.t[id]) return Promise.resolve(); clearTimeout(SVN.t[id]); delete SVN.t[id];
  return svnMotSave(id, SVN.m[id].note).catch(() => toast("Ton mot n’a pas pu être gardé : plus de place sur l’appareil."));
}
const svnFlushAll = () => Object.keys(SVN.t).forEach(svnFlush);

// ---------- à l'écran ----------
const SVN_CAM = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>';
// la case ouvre le menu normal du téléphone (photothèque, appareil photo, fichiers) : c'est lui qui le dessine
// Le champ de fichier est hors de l'écran dessiné (#app) : la synchro peut redessiner pendant que le menu est ouvert, la photo choisie arrive quand même.
const svnPick = (id, big) => `<button class="snadd ${big ? "big" : ""} ${SVN.w[id] ? "wait" : ""}" data-act="snAdd" data-id="${esc(id)}">${SVN_CAM}<span>${big ? "Ajouter des photos" : "Ajouter"}</span></button>`;
function svnMenu(id) {
  let f = document.getElementById("svnFile"); if (!f) { f = document.createElement("input"); f.type = "file"; f.id = "svnFile"; f.accept = "image/*"; f.multiple = true; f.hidden = true; document.body.appendChild(f); }
  f.dataset.svn = id; f.value = ""; f.click();
}
// clavier fermé avant de changer d'écran : tant qu'on écrit, render() attend (ui.js)
const svnClavier = () => { const a = document.activeElement; if (a && a.matches && a.matches("[data-mot]")) a.blur(); };
const svnPhHTML = (id, edit) => { const L = (SVN.m[id] || { ph: [] }).ph;
  return L.length ? `<div class="snrow ${L.length === 1 && !edit ? "one" : ""}">${L.map((p, i) => `<figure><img src="${esc(p.src)}" alt="${`Photo ${i + 1} sur ${L.length}`}">${edit ? `<button data-act="snDel" data-id="${esc(id)}" data-k="${esc(p.k)}" aria-label="Retirer la photo ${i + 1}">✕</button>` : ""}</figure>`).join("")}${edit && L.length < SVN_MAX ? svnPick(id) : ""}</div>` : edit ? svnPick(id, true) : ""; };
const svnMotHTML = id => `<label class="snmot"><textarea data-mot="${esc(id)}" rows="1" maxlength="${SVN_MOT}" placeholder="Un petit mot" aria-label="Un petit mot">${esc((SVN.m[id] || {}).note || "")}</textarea></label><p class="snici">Photos et mot restent sur cet appareil, pas dans la sauvegarde.</p>`;
// edit : écran « Ta séance », ou ⋯ d'une séance passée ; sinon la page de la séance montre ce qu'il y a, ou rien
function svnHTML(id, edit) {
  if (!(id in SVN.m)) { SVN.m[id] = { note: "", ph: [] }; if (window.indexedDB) svnLoad(id).then(() => svnPaint(id)).catch(() => {}); }
  return `<div class="sn" data-sn="${esc(id)}" data-e="${edit ? 1 : ""}">${svnIn(id, edit)}</div>`;
}
const svnIn = (id, edit) => `<div class="snph">${svnPhHTML(id, edit)}</div>${edit ? svnMotHTML(id) : (SVN.m[id] || {}).note ? `<p class="sndit" translate="no">${esc(SVN.m[id].note)}</p>` : ""}`;
// seul ce bloc est redessiné : le mot en cours d'écriture garde le clavier et le curseur
function svnPaint(id) {
  $$(".sn").forEach(b => { if (b.dataset.sn !== id) return; const e = !!b.dataset.e; if (!e) { b.innerHTML = svnIn(id, false); return; }
    const x = b.querySelector(".snrow"), at = x ? x.scrollLeft : 0; b.querySelector(".snph").innerHTML = svnPhHTML(id, true); const y = b.querySelector(".snrow"); if (y) y.scrollLeft = at;
    const m = b.querySelector("textarea"); if (m && document.activeElement !== m && !SVN.t[id]) m.value = SVN.m[id].note; svnTaille(m); });
}
const svnTailles = () => $$("[data-mot]").forEach(svnTaille); window.addEventListener("resize", svnTailles); // après un dessin complet (finvue.js), écran tourné
const svnTaille = m => { if (m) { m.style.height = "auto"; m.style.height = m.scrollHeight + "px"; } };
document.addEventListener("input", e => { const m = e.target; if (!m.matches || !m.matches("[data-mot]")) return; svnMot(m.dataset.mot, m.value); svnTaille(m); });
document.addEventListener("focusout", e => { if (e.target.matches && e.target.matches("[data-mot]")) svnFlush(e.target.dataset.mot); });
document.addEventListener("visibilitychange", () => { if (document.hidden) svnFlushAll(); }); window.addEventListener("pagehide", svnFlushAll);
document.addEventListener("change", async e => {
  const el = e.target; if (!el.matches || !el.matches("[data-svn]") || !el.files || !el.files.length) return; const id = el.dataset.svn, L = [...el.files]; el.value = ""; SVN.w[id] = true; svnPaint(id);
  let R; try { R = await svnAdd(id, L); } catch (x) { R = { place: true }; } delete SVN.w[id]; svnPaint(id); const m = svnSay(R); if (m) mfToast(m);
});
Object.assign(ACT, {
  snDel: async el => { const { id, k } = el.dataset; let back; try { back = await svnDel(id, k); } catch (e) { return; } svnPaint(id); mfToast("Photo retirée", () => { back().then(() => svnPaint(id)).catch(() => {}); }); },
  snAdd: el => { if (!SVN.w[el.dataset.id]) svnMenu(el.dataset.id); },
  snOpen: el => { S.snEdit = el.dataset.v; closeSheet(); render(); window.scrollTo(0, 0); },
  snOk: () => { const id = S.snEdit; svnClavier(); S.snEdit = null; svnFlush(id).then(() => render()); }
});
// ---------- le pont de l'appli iPhone / Android ----------
const SVX = {
  get: id => svnLoad(id), add: async (id, src) => { let R; try { R = await svnAdd(id, [src]); } catch (e) { R = { place: true }; } return Object.assign({ say: svnSay(R) }, await svnLoad(id)); },
  back: {}, del: async (id, k) => { SVX.back[id] = await svnDel(id, k); return svnLoad(id); }, undo: async id => { const f = SVX.back[id]; delete SVX.back[id]; if (f) await f(); return svnLoad(id); },
  mot: (id, txt) => { clearTimeout(SVN.t[id]); delete SVN.t[id]; return svnMotSave(id, txt).then(() => true, () => false); }
};
