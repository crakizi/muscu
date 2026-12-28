// ===================== LA PHOTO DE LA COUVERTURE (24/12/2026) =====================
// Elle RESTE SUR L'APPAREIL (IndexedDB muscu_couv, une photo par séance), jamais envoyée, ni dans la synchro ni dans la sauvegarde. Elle est réduite
// et redessinée : les infos cachées de la photo (lieu, date) sont perdues. Cadrage et dessin : cartecouverture.js ; écran : finvue.js.
// { id, src (couleur), nb (noir et blanc), w, h, x, y, z }
const CP = { db: null, m: {} }, CP_COTE = 1920;
function cpDB() { return CP.db || (CP.db = new Promise((ok, ko) => { const r = indexedDB.open("muscu_couv", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => { CP.db = null; ko(r.error); }; })); }
const cpTx = (mode, f) => cpDB().then(db => new Promise((ok, ko) => { const tx = db.transaction("p", mode), r = f(tx.objectStore("p")); tx.oncomplete = () => ok(r && r.result); tx.onerror = tx.onabort = () => ko(tx.error); }));
let cpT = 0; const cpVu = () => { clearTimeout(cpT); cpT = setTimeout(() => { if (!S.sheet && (S.tab === "partage" || S.tab === "fin" || S.progSub === "cartes")) render(); }, 30); }; // plusieurs photos lues : un seul dessin
// la photo de cette séance : lue une fois, puis l'écran est redessiné si elle existe
function cpGet(id) {
  if (id in CP.m || !window.indexedDB) return CP.m[id] || null; CP.m[id] = null;
  cpTx("readonly", st => st.get(id)).then(r => { if (r && !CP.m[id]) { CP.m[id] = r; cpVu(); } }).catch(() => {}); return null;
}
const cpPut = p => { CP.m[p.id] = p; return cpTx("readwrite", st => st.put(p)).catch(() => toast("Photo utilisée, mais pas gardée : plus de place sur l’appareil.")); };
const cpDel = id => { CP.m[id] = null; return cpTx("readwrite", st => st.delete(id)).catch(() => {}); };
// un fichier choisi → deux images prêtes (couleur, noir et blanc), 1920 de grand côté au plus
function cpLire(file) {
  return new Promise((ok, ko) => {
    const im = new Image(), url = typeof file === "string" ? file : URL.createObjectURL(file);
    im.onerror = () => { URL.revokeObjectURL(url); ko(new Error("photo")); };
    im.onload = () => { try {
      const k = Math.min(1, CP_COTE / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement("canvas"), w = cv.width = Math.max(1, Math.round(im.naturalWidth * k)), h = cv.height = Math.max(1, Math.round(im.naturalHeight * k)), c = cv.getContext("2d", { willReadFrequently: true });
      c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url); const src = cv.toDataURL("image/jpeg", 0.85), D = c.getImageData(0, 0, w, h), a = D.data;
      for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722; // même gris que l'iPhone
      c.putImageData(D, 0, 0); ok({ src, nb: cv.toDataURL("image/jpeg", 0.85), w, h, x: 0.5, y: 0.5, z: 1 });
    } catch (e) { ko(e); } };
    im.src = url;
  });
}
// app iPhone : la photo est choisie dans l'app, qui en donne une copie réduite pour « Mes cartes ». { src, w, h, x, y, z }, seulement le cadrage { x, y, z }, ou null = retirée
async function cpRecu(id, p) {
  try { if (!p) await cpDel(id); else { const old = CP.m[id] || await cpTx("readonly", st => st.get(id)), q = p.src ? Object.assign({ id }, await cpLire(p.src)) : old; if (q) await cpPut(Object.assign({}, q, { x: p.x, y: p.y, z: p.z })); } cpVu(); } catch (e) {}
}
// ---------- « Ma photo » : cadrer, changer, retirer ----------
const cpDraw = p => { const o = crOpts(), c = crCouv(crData(p.id), { hide: o.hide }); return cdCard(c, { sq: o.sq, bw: o.bw, who: crWho(o), photo: Object.assign({}, p, { src: o.bw ? p.nb : p.src }) }); };
function cpSheet() {
  const p = S.pt && CP.m[S.pt.id]; if (!p) return ""; const o = crOpts();
  return `<div data-u="muscu"><h2 style="margin:0 0 12px">Ma photo</h2><div class="cpbox ${o.sq ? "sq" : ""}" id="cpBox">${cdSvg(cpDraw(p), 'aria-hidden="true"')}</div>
    <label class="cpz"><span>Zoom</span><input type="range" id="cpZ" min="1" max="${CV_ZMAX}" step="0.05" value="${p.z}"></label><p class="xs mut c" style="margin:0 0 6px">Glisse la photo pour la déplacer. Elle reste sur cet appareil.</p>
    <div class="cptwo"><label class="ghost" tabindex="0">Changer<input type="file" accept="image/*" data-couv hidden></label><button class="ghost" data-act="cpDel">Retirer</button></div>
    <button class="finok" style="width:100%" data-act="cpOk">OK</button></div>`;
}
// glisser et zoomer : seule l'image bouge, l'écran n'est pas redessiné
function cpMove(f) { const id = S.pt && S.pt.id, p = CP.m[id], im = document.querySelector("#cpBox image"); if (!p || !im) return; const H = crOpts().sq ? 1080 : 1920, n = CP.m[id] = f(p, 1080, H), q = cvPlace(n, 1080, H); im.setAttribute("x", q.x); im.setAttribute("y", q.y); im.setAttribute("width", q.w); im.setAttribute("height", q.h); }
(function () {
  let at = null; const pts = new Map(), gap = () => { const [a, b] = [...pts.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("#cpBox"); if (!b) return; e.preventDefault(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { b.setPointerCapture(e.pointerId); } catch (x) {} at = { d: gap(), k: 1080 / b.clientWidth }; });
  document.addEventListener("pointermove", e => { const l = pts.get(e.pointerId); if (!l || !at) return; const n = { x: e.clientX, y: e.clientY }; pts.set(e.pointerId, n); const d = gap();
    if (pts.size > 1) { if (at.d && d) { cpMove((p, W, H) => cvZoom(p, W, H, p.z * d / at.d)); const z = document.getElementById("cpZ"); if (z) z.value = CP.m[S.pt.id].z; } at.d = d; } else cpMove((p, W, H) => cvGlisse(p, W, H, (n.x - l.x) * at.k, (n.y - l.y) * at.k)); });
  const up = e => { if (pts.delete(e.pointerId) && at) { at.d = gap(); if (!pts.size) { at = null; const p = S.pt && CP.m[S.pt.id]; if (p) cpPut(p); } } }; document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  document.addEventListener("input", e => { if (e.target.id === "cpZ") cpMove((p, W, H) => cvZoom(p, W, H, +e.target.value)); });
  document.addEventListener("change", async e => { const el = e.target; if (el.id === "cpZ") { const p = S.pt && CP.m[S.pt.id]; if (p) cpPut(p); return; }
    if (!el.matches || !el.matches("[data-couv]") || !el.files || !el.files[0] || !S.pt) return; const id = S.pt.id, f = el.files[0]; el.value = "";
    try { const p = Object.assign({ id }, await cpLire(f)); await cpPut(p); if (crOpts().tr || crOpts().np) crSetOpts({ tr: false, np: false }); if (S.tab === "partage" || S.tab === "fin") render(); } catch (x) { toast("Cette photo n’a pas pu être lue. Essaie avec une autre."); } });
  Object.assign(ACT, {
    cpOpen: () => { if (crOpts().tr || crOpts().np) crSetOpts({ tr: false, np: false }); openSheet(cpSheet); render(); }, cpOk: () => { closeSheet(); render(); },
    cpDel: () => { const id = S.pt && S.pt.id; if (!id) return; cpDel(id); closeSheet(); render(); }
  });
})();
