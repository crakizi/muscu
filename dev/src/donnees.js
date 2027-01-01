// ===================== MES DONNÉES : SAUVEGARDER, RESTAURER, TABLEAU POUR EXCEL (décision 3 de la Séance, 18/12) =====================
// Profil › Mes données. Idée : la page d'export à deux boutons des grandes applis de muscu ; à notre sauce : le fichier se REMET dans
// l'app (leur export ne se réimporte pas) et le tableau s'ouvre tel quel dans Excel en français.
//  · « Sauvegarder » : un fichier JSON de tout le compte (tous les documents de Store), sans les clés secrètes des réglages (V303).
//  · « Restaurer » : rien n'est perdu. Ce qui manque est ajouté ; ce qui est identique est ignoré ; ce qui est différent garde la
//    version de l'app, sauf si la personne choisit « Remplacer aussi… » puis confirme (V304). L'ancien texte « Copier une
//    sauvegarde » (Store.docs en JSON) se restaure de la même façon.
//  · « Tableau pour Excel » : séances et séries, ou repas du journal ; CSV « ; », virgule décimale, UTF-8 avec BOM (V305).
// Dans l'app iPhone (window.MUSCU_FILES, posé par l'app) : le fichier part au partage iOS (message « file ») et « Choisir le fichier »
// ouvre le sélecteur de fichiers de l'iPhone (message « pickFile », l'app rappelle donRestoreText). Test : dev/testdonnees.py.
const DON = (() => {
  const SECRET = /key$|token|secret|^spotify/i; // réglages jamais écrits dans le fichier (clé IA, clé des photos, jetons Spotify)
  const KNOWN = /^(d-|w-)|^(profile|program|settings)$/;
  const isObj = v => v != null && typeof v === "object";
  const noSecret = v => { const o = Object.assign({}, v); Object.keys(o).forEach(k => { if (SECRET.test(k)) delete o[k]; }); return o; };
  const secrets = v => { const o = {}; Object.keys(v || {}).forEach(k => { if (SECRET.test(k)) o[k] = v[k]; }); return o; };
  const stable = v => (Array.isArray(v) ? `[${v.map(stable).join(",")}]` : isObj(v) ? `{${Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + stable(v[k])).join(",")}}` : JSON.stringify(v));
  const cmp = (k, v) => stable(k === "settings" && isObj(v) ? noSecret(v) : v);
  function pack(docs, now) {
    const out = {};
    Object.keys(docs).sort().forEach(k => { const v = docs[k]; if (v == null) return; out[k] = k === "settings" && isObj(v) ? noSecret(v) : v; });
    return { app: "muscu", type: "sauvegarde", v: 1, date: new Date(now || Date.now()).toISOString(), n: Object.keys(out).length, docs: out };
  }
  // texte d'un fichier ou d'un collage → { docs, date } ; null si ce n'est pas une sauvegarde de l'app
  function unpack(text) {
    let o; try { o = JSON.parse(String(text || "").replace(/^\uFEFF/, "").trim()); } catch (e) { return null; }
    if (!isObj(o) || Array.isArray(o)) return null;
    const docs = o.app === "muscu" && isObj(o.docs) ? o.docs : o, date = o.app === "muscu" ? o.date || null : null;
    const ks = Object.keys(docs); if (!ks.length || !ks.some(k => KNOWN.test(k))) return null;
    if (!ks.every(k => (docs[k] === null || isObj(docs[k])) && !/[<>"]|^(__proto__|constructor|prototype)$/.test(k))) return null; // un nom de document n'a jamais ces signes (fichier piégé, 24/12)
    const clean = {}; ks.forEach(k => { if (docs[k] != null && k !== "accord") clean[k] = docs[k]; }); // « accord » : la réponse du compte ouvert reste, jamais celle d'un fichier
    return { docs: clean, date, cle: isObj(clean.settings) && !!(clean.settings.geminiKey || clean.settings.pollKey) };
  }
  function plan(cur, inc) {
    const add = [], same = [], diff = [];
    Object.keys(inc).sort().forEach(k => { const c = cur[k]; if (c == null) add.push(k); else if (cmp(k, c) === cmp(k, inc[k])) same.push(k); else diff.push(k); });
    return { add, same, diff };
  }
  // ce qu'on écrit pour un document du fichier : pour les réglages, les clés secrètes de l'app restent
  const incoming = (k, v, cur) => (k === "settings" && isObj(v) ? Object.assign(noSecret(v), secrets(cur)) : v);
  // ---- tableau pour Excel en français ----
  const num = (v, d) => { const x = +v; if (!isFinite(x)) return ""; const p = 10 ** d; return String(Math.round(x * p) / p).replace(".", ","); };
  const txt = v => { const s = String(v ?? ""); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; }; // jamais lu comme une formule
  const cell = v => { const s = String(v ?? ""); return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const two = n => String(n).padStart(2, "0");
  const dFr = d => `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`, hFr = d => `${two(d.getHours())}:${two(d.getMinutes())}`;
  const csv = rows => "\uFEFF" + rows.map(r => r.map(cell).join(";")).join("\r\n") + "\r\n";
  const KIND = s => (s.wu ? "Échauffement" : s.k === "d" ? "Dégressive" : s.k === "f" ? "Échec" : typeof SVR !== "undefined" && SVR.kindOf(s) !== "n" ? `${SVR.typeOf(s.k)[2]}${Array.isArray(s.rp) && s.rp.length > 1 ? ` (${s.rp.join("+")})` : ""}` : "Normale"); // techniques avancées (18/12) : nom en entier, mini-séries entre parenthèses
  function csvSeances(docs, nameOf, mtOf) {
    // « Début de la séance » et « Fin de la séance » (23/12) : pour que notre import (recuperer.js) relise le tableau à l'identique
    const rows = [["Date", "Heure", "Séance", "Exercice", "N°", "Type", "Charge", "Unité", "Reps", "Durée (s)", "Distance (km)", "RIR", "Note de séance", "Début de la séance", "Fin de la séance"]];
    Object.keys(docs).filter(k => k.startsWith("w-") && isObj(docs[k]) && !docs[k].live).map(k => docs[k]).sort((a, b) => (a.start || 0) - (b.start || 0)).forEach(w => {
      const d0 = new Date(w.start || 0), d1 = new Date(w.end || w.start || 0), deb = `${hFr(d0)}:${two(d0.getSeconds())}`, fin = `${dFr(d1)} ${hFr(d1)}:${two(d1.getSeconds())}`; let first = true;
      (w.ex || []).forEach(e => (e.sets || []).forEach((s, j) => {
        const mt = mtOf(e.id) || "wr", hasW = mt === "wr" || mt === "lest" || mt === "assist" || +s.w > 0, ch = hasW ? num(s.w || 0, 2) : "";
        rows.push([dFr(d0), hFr(new Date(s.t || w.start || 0)), txt(w.name || "Séance"), txt(nameOf(e.id)), j + 1, KIND(s), ch,
          ch === "" ? "" : mt === "lest" ? "kg (lest)" : mt === "assist" ? "kg (aide)" : "kg", +s.r > 0 ? String(s.r) : "", +s.sec > 0 ? String(Math.round(s.sec)) : "",
          +s.km > 0 ? num(s.km, 2) : "", s.rir != null && !s.wu ? String(s.rir) : "", first ? txt(w.notes || "") : "", deb, fin]);
        first = false;
      }));
    });
    return csv(rows);
  }
  function csvRepas(docs) {
    const rows = [["Date", "Heure", "Repas", "Aliment", "Marque", "Quantité (g)", "Calories (kcal)", "Protéines (g)", "Glucides (g)", "Lipides (g)", "Fibres (g)"]];
    Object.keys(docs).filter(k => /^d-\d{4}-\d{2}-\d{2}$/.test(k) && isObj(docs[k])).sort().forEach(k => {
      const date = `${k.slice(10, 12)}/${k.slice(7, 9)}/${k.slice(2, 6)}`; // d-AAAA-MM-JJ
      (docs[k].entries || []).forEach(e => { const n = e.n || {};
        rows.push([date, e.t ? hFr(new Date(e.t)) : "", txt(e.meal || ""), txt(e.name || ""), txt(e.brand || ""), num(e.g || 0, 1), num(n.kcal || 0, 0), num(n.p || 0, 1), num(n.c || 0, 1), num(n.f || 0, 1), num(n.fib || 0, 1)]); });
    });
    return csv(rows);
  }
  return { pack, unpack, plan, incoming, csvSeances, csvRepas, noSecret, stable };
})();

// ---------- écrans (Profil › Mes données) ----------
const donInApp = () => !!(window.MUSCU_FILES && window.ReactNativeWebView);
function donFile(name, mime, text) {
  if (donInApp()) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: "file", name, mime, text })); return true; } // partage iOS (app iPhone)
  if (window.MUSCU_EXPO) return false; // app iPhone pas encore à jour : un téléchargement ne ferait rien
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return true;
}
// boutons de la carte « Mes données » (ui.js, profileView)
const donButtonsHTML = () => `<div class="row" style="gap:8px"><button class="sec grow" data-act="donSave">Sauvegarder</button><button class="sec grow" data-act="donRestore">Restaurer</button></div>
  <button class="sec" style="width:100%;margin-top:8px" data-act="donCsv">Tableau pour Excel</button>${typeof recupProfilHTML === "function" ? recupProfilHTML() : ""}
  <p class="xs mut" style="margin:8px 0 0">« Sauvegarder » crée un fichier de tout ton compte, à remettre avec « Restaurer ». Il contient tes données de santé : garde-le pour toi. Les photos et les mots de tes séances n’y sont pas : ils restent sur cet appareil. <button class="linkbtn" data-act="exportData">Copier en texte</button></p>`;
const DON_LAB = { profile: "ton profil", program: "ton programme", settings: "tes réglages" };
function donLabel(k, v) {
  if (k.startsWith("w-") && v) return `séance « ${seaVu(v.name || "Séance")} » du ${new Date(v.start || 0).toLocaleDateString("fr-FR")}`;
  if (k.startsWith("d-")) return `journal du ${k.slice(10, 12)}/${k.slice(7, 9)}/${k.slice(2, 6)}`;
  if (k.startsWith("card-")) return "une carte de séance";
  return DON_LAB[k] || k;
}
function donCount(ids) {
  const w = ids.filter(k => k.startsWith("w-")).length, d = ids.filter(k => k.startsWith("d-")).length, o = ids.length - w - d, pl = (n, a, b) => `${n} ${n > 1 ? b : a}`;
  const parts = [w ? pl(w, "séance", "séances") : "", d ? pl(d, "jour du journal", "jours du journal") : "", o ? pl(o, "autre élément", "autres éléments") : ""].filter(Boolean);
  return parts.length > 1 ? parts.slice(0, -1).join(", ") + " et " + parts[parts.length - 1] : parts[0] || "";
}
function donRestoreText(text) {
  if (String(text || "").length > DON_MAX) { toast("Trop gros : ce n'est pas une sauvegarde de l'app"); return false; }
  const u = DON.unpack(text); if (!u) { toast("Ce n'est pas une sauvegarde de l'app"); return false; }
  const live = liveWorkout(), p = DON.plan(Store.docs, u.docs);
  let enCours = !!live; const vive = k => !!u.docs[k].live; // jamais une 2e séance en cours (V306), et une séance finie ne redevient jamais « en cours »
  p.add = p.add.filter(k => !vive(k) || (!enCours && (enCours = true))); p.diff = p.diff.filter(k => !vive(k));
  S.don = Object.assign({ docs: u.docs, date: u.date, cle: u.cle }, p); openSheet(donPlanSheet); return true;
}
function donPlanSheet() {
  const P = S.don; if (!P) return ""; const n = P.diff.length;
  const date = P.date ? ` du ${new Date(P.date).toLocaleDateString("fr-FR")}` : "";
  const lines = [P.add.length ? `<p class="sm" style="margin:0 0 6px"><b>${donCount(P.add)}</b> à ajouter.</p>` : "",
    n ? `<p class="sm" style="margin:0 0 6px">${n} élément${n > 1 ? "s" : ""} différent${n > 1 ? "s" : ""} de ce que tu as maintenant (${esc(P.diff.slice(0, 2).map(k => donLabel(k, Store.get(k))).join(", "))}${n > 2 ? "…" : ""}) : ta version est gardée.</p>` : "",
    P.same.length ? `<p class="xs mut" style="margin:0 0 6px">${P.same.length} déjà dans l'app, identique${P.same.length > 1 ? "s" : ""}.</p>` : "",
    P.cle ? `<p class="xs mut" style="margin:0 0 6px">Par sécurité, les clés écrites dans le fichier ne sont pas reprises : remets-les dans Réglages si besoin.</p>` : ""].join("");
  const none = !P.add.length && !n;
  return `<div><h2 style="margin:0 0 2px">Restaurer la sauvegarde${esc(date)}</h2><p class="xs mut" style="margin:0 0 12px">Rien de ce que tu as déjà n'est effacé sans te le demander.</p>
    ${none ? `<p class="sm">Tout est déjà dans l'app.</p>` : lines}
    ${P.add.length ? `<button style="width:100%;margin-top:6px" data-act="donAdd">Ajouter ce qui manque</button>` : ""}
    ${n ? `<button class="sec dangertxt" style="width:100%;margin-top:8px" data-act="donAll">Remplacer aussi ${n > 1 ? `les ${n} différents` : "l'élément différent"}</button>` : ""}
    <button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">${none ? "Fermer" : "Annuler"}</button></div>`;
}
// écrit en une fois (un seul enregistrement sur l'appareil), marqué à synchroniser comme Store.set
function donWrite(ids) {
  const P = S.don, now = Date.now(); if (Store.fresh) Store.fresh(); /* autre onglet (24/12) */ const cur = Store.get("settings", {});
  if (!Store.meta || typeof Store.persist !== "function") { ids.forEach(k => Store.set(k, DON.incoming(k, P.docs[k], cur))); return true; }
  const old = ids.map(k => [k, Store.docs[k], Store.meta.upd[k], Store.meta.dirty[k]]), back = (o, k, v) => { if (v === undefined) delete o[k]; else o[k] = v; };
  ids.forEach(k => { Store.docs[k] = DON.incoming(k, P.docs[k], cur); Store.meta.upd[k] = now; Store.meta.dirty[k] = true; });
  if (!Store.persist()) { // appareil plein : tout revient comme avant, et on le dit
    old.forEach(([k, d, u, y]) => { back(Store.docs, k, d); back(Store.meta.upd, k, u); back(Store.meta.dirty, k, y); }); Store.persist();
    toast("Cet appareil est plein : rien n'a été restauré. Libère de la place, puis recommence."); return false;
  }
  Store.emit(); if (typeof Sync !== "undefined") Sync.soon(); return true;
}
function donDone(nAdd, nRep) { S.don = null; closeSheet(); toast(`Restauré : ${nAdd} ajouté${nAdd > 1 ? "s" : ""}${nRep ? ` · ${nRep} remplacé${nRep > 1 ? "s" : ""}` : ""}`); render(); }
Object.assign(ACT, {
  donSave: () => {
    const f = DON.pack(Store.docs), ok = donFile(`muscu-sauvegarde-${todayKey()}.json`, "application/json", JSON.stringify(f, null, 1));
    if (!ok) { navigator.clipboard && navigator.clipboard.writeText(JSON.stringify(f.docs)).catch(() => {}); /* sans les clés secrètes (relecture du 20/12) */ toast("Mets à jour l'app iPhone pour un fichier · sauvegarde copiée en texte"); return; }
    if (!donInApp()) toast("Sauvegarde enregistrée");
  },
  donRestore: () => openSheet(() => `<div><h2 style="margin:0 0 4px">Restaurer une sauvegarde</h2><p class="xs mut" style="margin:0 0 12px">Choisis le fichier enregistré avec « Sauvegarder ». Rien de ce que tu as déjà n'est effacé sans te le demander.</p>
    ${donInApp() ? `<button style="width:100%" data-act="donPick">Choisir le fichier</button>` : `<label class="btn" style="display:block;text-align:center">Choisir le fichier<input type="file" accept=".json,application/json,text/plain" data-don="file" hidden></label>`}
    <details style="margin-top:12px"><summary class="xs mut">Coller le texte d'une ancienne sauvegarde</summary><textarea id="impTxt" style="margin-top:8px"></textarea><button class="sec" style="width:100%;margin-top:8px" data-act="importGo">Restaurer ce texte</button></details>
    <button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">Annuler</button></div>`),
  donPick: () => { if (donInApp()) window.ReactNativeWebView.postMessage(JSON.stringify({ type: "pickFile" })); },
  donAdd: () => { const P = S.don; if (!P) return; if (donWrite(P.add)) donDone(P.add.length, 0); },
  donAll: () => { const P = S.don; if (!P) return; const n = P.diff.length;
    openSheet(() => `<div><h2 style="margin:0 0 4px">Remplacer ${n > 1 ? `ces ${n} éléments` : "cet élément"} ?</h2><p class="sm" style="margin:0 0 6px">Ta version actuelle sera perdue : ${esc(P.diff.slice(0, 3).map(k => donLabel(k, Store.get(k))).join(", "))}${n > 3 ? "…" : ""}.</p>
      <p class="xs mut" style="margin:0 0 12px">Ce qui n'est pas dans le fichier (séances et repas notés depuis) reste.${P.add.length ? ` Les ${P.add.length} éléments qui manquent sont ajoutés aussi.` : ""}</p>
      <div class="row" style="gap:8px"><button class="sec grow" data-act="donBack">Annuler</button><button class="grow" style="background:var(--red);color:#fff" data-act="donAllOk">Remplacer</button></div></div>`); },
  donBack: () => openSheet(donPlanSheet),
  donAllOk: () => { const P = S.don; if (!P) return; if (donWrite([...P.add, ...P.diff])) donDone(P.add.length, P.diff.length); },
  donCsv: () => openSheet(() => `<div><h2 style="margin:0 0 4px">Tableau pour Excel</h2><p class="xs mut" style="margin:0 0 12px">Un fichier qui s'ouvre dans Excel, Numbers ou Google Sheets.</p>
    <div class="wmenu"><button data-act="donCsvGo" data-v="seances">Séances et séries</button><button data-act="donCsvGo" data-v="repas">Repas du journal</button></div>
    <button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">Annuler</button></div>`),
  donCsvGo: el => { const s = el.dataset.v === "seances";
    const text = s ? DON.csvSeances(Store.docs, id => getEx(id).name, id => (typeof mtOf === "function" ? mtOf(id) : "wr")) : DON.csvRepas(Store.docs);
    const ok = donFile(`muscu-${s ? "seances" : "repas"}-${todayKey()}.csv`, "text/csv;charset=utf-8", text); closeSheet();
    if (!ok) toast("Mets à jour l'app iPhone pour le tableau"); else if (!donInApp()) toast("Tableau enregistré"); },
});
const DON_MAX = 30e6; // 30 Mo : une sauvegarde complète tient dans moins de 10 (l'appareil n'en garde pas plus)
document.addEventListener("change", ev => { const el = ev.target; if (!el || !el.dataset || el.dataset.don !== "file") return;
  const f = el.files && el.files[0]; el.value = ""; if (!f) return;
  if (f.size > DON_MAX) { toast("Fichier trop gros : ce n'est pas une sauvegarde de l'app"); return; } // sinon la page se fige à le lire
  const r = new FileReader(); r.onload = () => donRestoreText(String(r.result || "")); r.onerror = () => toast("Fichier illisible"); r.readAsText(f); });
