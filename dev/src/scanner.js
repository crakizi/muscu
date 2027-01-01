// ===================== SCANNER CODE-BARRES EN DIRECT (caméra) =====================
const Scanner = {
  reader: null, el: null, stream: null,
  hub: false,
  async open(onCode, title, hub) {
    this.hub = !!hub; document.activeElement?.blur?.(); // champ « Chercher » encore ouvert : clavier et page décalée
    if (!navigator.mediaDevices?.getUserMedia) { toast("Caméra indisponible ici : prends le code en photo."); return; }
    const Z = await loadZXing(); if (!Z) { toast("Scanner indisponible (connexion ?)"); return; }
    this.close();
    const el = document.createElement("div"); this.el = el; el.className = "scanov"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", title || "Scanne le code-barres");
    // deux sorties toujours visibles (01/01/2027) : « ‹ Retour » en haut à gauche et « Fermer » en bas, sous le pouce
    el.innerHTML = `<div class="scantop"><button id="scanClose">‹ Retour</button><span>${esc(title || "Scanne le code-barres")}</span></div>
      <div class="scancam"><video id="scanVid" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover"></video>
        <div style="position:absolute;left:10%;right:10%;top:38%;height:24%;border:3px solid var(--fn-ok,#22c55e);border-radius:16px;box-shadow:0 0 0 2000px rgba(0,0,0,.35)"></div>
        <div style="position:absolute;left:12%;right:12%;top:50%;height:2px;background:var(--fn-ok,#22c55e);opacity:.8;animation:blink 1.2s infinite"></div></div>
      <div class="scanbas"><div class="scanaide">Place le code-barres dans le cadre vert, il se lit tout seul.</div>
        ${this.hub ? `<div class="scanmodes"><label>📸 Photo du plat<input type="file" accept="image/*" capture="environment" data-file="hubphoto" style="display:none"></label><label>🏷️ Étiquette / produit<input type="file" accept="image/*" multiple data-file="hubprod" style="display:none"></label><button id="scanSearch">🔎 Chercher</button></div>` : ""}
        <div class="row" style="margin-top:10px;justify-content:center"><input id="scanManual" inputmode="numeric" placeholder="ou tape le code" style="max-width:200px;background:#111;color:#fff;border-color:#333"><button class="small" id="scanManualOk">OK</button></div>
        <button id="scanClose2">Fermer</button></div>`;
    document.body.appendChild(el);
    // iPhone : clavier ouvert ou page agrandie, l'écran visible n'est plus la page entière ; le scanner suit ce qu'on voit vraiment
    const vv = window.visualViewport, place = () => { if (vv) Object.assign(el.style, { left: vv.offsetLeft + "px", top: vv.offsetTop + "px", width: vv.width + "px", height: vv.height + "px" }); const W = vv ? vv.width : innerWidth, H = vv ? vv.height : innerHeight; el.classList.toggle("court", H < 420); el.classList.toggle("couche", H < 420 && innerWidth > innerHeight && W > 480); };
    // app de l'iPhone ou raccourci sur l'écran d'accueil : la page passe sous l'heure et la batterie, et la marge donnée par l'iPhone peut valoir 0.
    // « Fermer » y était caché (Vuthy, 01/01/2027) : marge minimale, encoche ou îlot (62) ou petit iPhone (20)
    if (/iPhone|iPod/.test(navigator.userAgent) && (window.MUSCU_EXPO || navigator.standalone)) el.style.setProperty("--sc-haut", (Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) > 1.9 ? 62 : 20) + "px");
    const key = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.close(); } };
    place(); vv?.addEventListener("resize", place); vv?.addEventListener("scroll", place); document.addEventListener("keydown", key, true);
    this.off = () => { vv?.removeEventListener("resize", place); vv?.removeEventListener("scroll", place); document.removeEventListener("keydown", key, true); };
    el.querySelector("#scanClose").onclick = el.querySelector("#scanClose2").onclick = () => this.close();
    const ss = el.querySelector("#scanSearch"); if (ss) ss.onclick = () => { this.close(); resetAdd(defaultMeal()); S.add.tab = "search"; openSheet(addSheet); };
    el.querySelector("#scanManualOk").onclick = () => { const v = el.querySelector("#scanManual").value.replace(/\D/g, ""); if (v) { this.close(); onCode(v); } };
    try {
      const hints = new Map(); hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.CODE_128]);
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (this.el !== el) { st.getTracks().forEach(x => x.stop()); return; } // fermé pendant que la caméra s'ouvrait : l'éteindre
      this.stream = st; this.reader = new Z.BrowserMultiFormatReader(hints, 300);
      await this.reader.decodeFromStream(st, "scanVid", (res) => {
        if (res && this.el === el) { const code = res.getText(); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} this.close(); onCode(code); }
      });
    } catch (e) { if (this.el !== el) return; this.close(); toast(e?.name === "NotAllowedError" ? "Autorise l'accès à la caméra pour scanner." : "Caméra impossible à ouvrir : prends le code en photo."); }
  },
  close() { try { this.reader && this.reader.reset(); } catch (e) {} this.reader = null; this.stream?.getTracks().forEach(x => x.stop()); this.stream = null; this.off?.(); this.off = null; if (this.el) { this.el.remove(); this.el = null; } }
};
async function aiProductPhotos(blobs) {
  return aiJSON(`Tu reçois ${blobs.length} photo(s) d'un produit alimentaire acheté en supermarché${iaPays() ? ` (pays : ${iaPays()})` : ""} : l'emballage et/ou le tableau des valeurs nutritionnelles.
1) Identifie le produit : nom simple en français, marque, chiffres du code-barres s'ils sont lisibles.
2) Si un tableau nutritionnel est visible, recopie EXACTEMENT les valeurs pour 100 g / 100 ml ("valor energético" en kcal, grasas, saturadas, hidratos, azúcares, fibra, proteínas, sal). Sinon, donne des valeurs typiques pour ce produit et mets "estime": true.
3) Portion conseillée en g si indiquée.
Réponds UNIQUEMENT en JSON : {"name":"","brand":"","barcode":"chiffres ou vide","servingG":nombre ou null,"estime":false,"per100":{"kcal":n,"p":n,"c":n,"f":n,"fib":n,"sugar":n,"satfat":n,"salt":n}}`, blobs);
}

// ===================== PRODUIT INCONNU : « SAISIR L'ÉTIQUETTE » (lot L0, 18/12) =====================
// Recopier le tableau « pour 100 g » à la main : nom + calories, protéines, glucides, lipides ; fibres, sucres, sel repliés.
// Enregistré comme la photo de l'étiquette (saveMyFood, clé « bc » + code) : reconnu au prochain scan, dans « Mes aliments », synchronisé.
// Mêmes règles que l'iPhone (mobile/src/data/label.ts, testé par label.test.ts).
const LABEL_MAIN = [["kcal", "Calories", "kcal", 900], ["p", "Protéines", "g", 100], ["c", "Glucides", "g", 100], ["f", "Lipides", "g", 100]];
const LABEL_MORE = [["fib", "Fibres", "g"], ["sugar", "dont sucres", "g"], ["salt", "Sel", "g"]];
function labelNum(v) { const s = String(v ?? "").trim().replace(",", "."); if (!s) return null; return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN; }
function labelCheck(d) {
  const name = String(d.name || "").trim().slice(0, 80);
  if (!name) return { ok: false, field: "name", msg: "Donne un nom au produit." };
  const v = {}, lab = { kcal: "les calories", p: "les protéines", c: "les glucides", f: "les lipides", fib: "les fibres", sugar: "les sucres", salt: "le sel" };
  for (const [k, , , max] of LABEL_MAIN) {
    const n = labelNum(d[k]);
    if (n === null) return { ok: false, field: k, msg: `Recopie ${lab[k]} (pour 100 g). Mets 0 s’il n’y en a pas.` };
    if (isNaN(n) || n > max) return { ok: false, field: k, msg: `Vérifie ${lab[k]} : entre 0 et ${max} pour 100 g.` };
    v[k] = n;
  }
  if (v.p + v.c + v.f > 101) return { ok: false, field: "p", msg: "Protéines + glucides + lipides dépassent 100 g pour 100 g : vérifie les chiffres." };
  for (const [k] of LABEL_MORE) {
    const n = labelNum(d[k]);
    if (n !== null && (isNaN(n) || n > 100)) return { ok: false, field: k, msg: `Vérifie ${lab[k]} : entre 0 et 100 pour 100 g.` };
    v[k] = n ?? 0;
  }
  if (v.sugar > v.c + 0.5) return { ok: false, field: "sugar", msg: "Les sucres font partie des glucides : ils ne peuvent pas être plus grands." };
  return { ok: true, name, per100: { kcal: v.kcal, p: v.p, c: v.c, f: v.f, fib: v.fib, sugar: v.sugar, satfat: 0, salt: v.salt } };
}
// étape « produit inconnu » de la feuille Ajouter › Scanner : la saisie à la main d'abord, la photo de l'étiquette (IA) en dessous
function labelStepHTML(sc, A) {
  const L = sc.lab || {}, bad = k => sc.labField === k ? ' style="border-color:var(--fn-err,#dc2626)"' : "";
  const cell = ([k, l, u]) => `<label class="xs">${l} (${u})<input id="lab_${k}" inputmode="decimal" value="${esc(L[k] || "")}"${bad(k)}></label>`;
  const more = LABEL_MORE.some(([k]) => L[k]) || LABEL_MORE.some(([k]) => sc.labField === k);
  return `<div class="banner">Code ${esc(sc.barcode || "?")} inconnu (ni dans tes aliments ni dans Open Food Facts). Recopie le tableau « pour 100 g » du paquet : il sera reconnu au prochain scan.</div>
    <label class="xs">Nom du produit<input id="lab_name" placeholder="ex. Yaourt grec nature" maxlength="80" value="${esc(L.name || "")}"${bad("name")}></label>
    <div class="grid2" style="margin-top:6px">${LABEL_MAIN.map(cell).join("")}</div>
    <details class="ndet" style="margin-top:6px"${more ? " open" : ""}><summary class="xs" style="color:var(--acc)">Fibres, sucres, sel (facultatif)</summary><div class="grid2" style="margin-top:6px">${LABEL_MORE.map(cell).join("")}</div></details>
    <button style="width:100%;margin-top:10px" data-act="labelSave">Enregistrer</button>
    <p class="xs mut c" style="margin:12px 0 6px">ou, avec ta clé Gemini :</p>
    <label class="btn" style="display:block;text-align:center;background:var(--chip);color:var(--txt)">📸 Photo(s) de l'étiquette<input type="file" accept="image/*" multiple data-file="prodphotos" style="display:none"></label>
    ${A.busy ? `<p class="c"><span class="spin"></span> Lecture de l'étiquette…</p>` : ""}`;
}
function labelSaveWeb() {
  const sc = S.add.scan; if (!sc) return;
  const d = {}; ["name", ...LABEL_MAIN.map(x => x[0]), ...LABEL_MORE.map(x => x[0])].forEach(k => { const i = document.getElementById("lab_" + k); if (i) d[k] = i.value; });
  sc.lab = d; const r = labelCheck(d);
  if (!r.ok) { sc.labField = r.field; S.add.err = r.msg; renderSheet(); setTimeout(() => document.getElementById("lab_" + r.field)?.focus(), 0); return; }
  const food = saveMyFood({ name: r.name, brand: "", barcode: String(sc.barcode || "").replace(/\D/g, "") || null, per100: r.per100, unit: null });
  toast("Produit enregistré dans tes aliments"); S.add.err = ""; S.add.sel = food; S.add.g = 100; S.add.scan = null; renderSheet();
}
