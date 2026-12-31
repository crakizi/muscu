// ===================== L'ANCIENNE PHOTO DE LA COUVERTURE (24/12/2026, retirée de la carte le 31/12/2026) =====================
// La carte garde toujours le personnage. Les photos déjà mises restent ici, intactes, et s'affichent avec la séance (souvenirs.js).
// Elle RESTE SUR L'APPAREIL (IndexedDB muscu_couv, une photo par séance), jamais envoyée, ni dans la synchro ni dans la sauvegarde. Elle est réduite
// et redessinée : les infos cachées de la photo (lieu, date) sont perdues. Cadrage et dessin : cartecouverture.js ; écran : finvue.js.
// { id, src (couleur), nb (noir et blanc), w, h, x, y, z }
const CP = { db: null, m: {} }, CP_COTE = 1920;
function cpDB() { return CP.db || (CP.db = new Promise((ok, ko) => { const r = indexedDB.open("muscu_couv", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => { CP.db = null; ko(r.error); }; })); }
const cpTx = (mode, f) => cpDB().then(db => new Promise((ok, ko) => { const tx = db.transaction("p", mode), r = f(tx.objectStore("p")); tx.oncomplete = () => ok(r && r.result); tx.onerror = tx.onabort = () => ko(tx.error); }));
let cpT = 0; const cpVu = () => { clearTimeout(cpT); cpT = setTimeout(() => { if (!S.sheet && (S.tab === "partage" || S.tab === "fin" || S.progSub === "cartes")) render(); }, 30); }; // plusieurs photos lues : un seul dessin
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
