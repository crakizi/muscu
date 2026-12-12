// ===================== « MA SALLE » : ajouter son propre matériel (cahier § 18, décision de Vuthy du 11/12 à 13 h 06) =====================
// Cahier : docs/superpowers/specs/2026-12-11-ma-salle-design.md § 18 ; maquette validée par Vuthy (4 écrans).
// « Il manque quelque chose ? Ajouter › » ouvre la feuille « Ajouter un matériel » :
//   1. on tape un nom → « On connaît déjà » : les objets que le catalogue attend sans les avoir dans la liste (SALLE.connus, écrits dans
//      tools/salle_connus.json) ; un toucher et la ligne est créée, ses exercices reliés tout seuls ;
//   2. « Sinon » → créer le sien : nom, onglet, photo facultative, exercices reliés (choisis dans l'app, ou créés) ;
//   3. la ligne arrive en haut de son onglet, dans « Ajoutés par toi », cochée dans le lieu affiché seulement (src/sallevue.js) ;
//   4. dans l'autre sens : « Nouvel exercice » propose « Matériel · mes ajouts » avant la liste, et « + Ajouter un matériel ».
// Idée de Vuthy ; chez Liftoff et MyoAdapt on ne peut que cocher une liste fermée. Les données et la règle sont dans src/salle.js.
// La photo : réduite à 240 × 192 points puis gardée dans le document « salle » de la personne (son appareil et son compte) — jamais ailleurs.
// État : S.msa = { pas: "nom" | "form" | "exos", id (on modifie), nom, onglet, img (undefined = pas touchée, "" = retirée), img0, ex,
//                  q (recherche d'exercices), err, del (suppression à confirmer), lieu, retour (la feuille d'où l'on vient), cx (venu de « Nouvel exercice »),
//                  cx0 (le « Nouvel exercice » d'où l'on vient, mis de côté pendant « + Créer un exercice ») }
const MSA_IMG_OK = u => typeof u === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
// l'image d'une ligne : celle de la liste (nos rendus), la photo de la personne, ou l'image neutre
function msImgHTML(l, cls) {
  const c = "msimg" + (cls ? " " + cls : "");
  if (l && l.perso) return MSA_IMG_OK(l.img) ? `<span class="${c} msphoto" style="background-image:url(${l.img})" aria-hidden="true"></span>` : `<span class="${c} msi-neutre" aria-hidden="true"></span>`;
  return `<span class="${c} msi-${l ? l.id : "neutre"}" aria-hidden="true"></span>`;
}
const msaOngletNom = k => (SALLE.onglets.find(o => o[0] === k) || ["", ""])[1];
const msaNouveau = o => Object.assign({ pas: "nom", id: null, nom: "", onglet: null, img: undefined, img0: "", ex: [], q: "", err: "", del: false, lieu: lieuHabituel(), retour: null, cx: false }, o || {});
// ce qui est écrit dans le champ du nom passe dans l'état avant de redessiner la feuille
function msaLire() { const a = S.msa, el = document.getElementById("msaNom") || document.getElementById("msaNom2"); if (a && el) a.nom = el.value; }
// 1. le nom, et ce qu'on connaît déjà
function msaSugHTML(a) {
  const q = (a.nom || "").trim();
  if (q.length < 2) return `<p class="xs mut msaaide">Tape le nom de ta machine ou de ton matériel. On te propose d'abord ce que l'app connaît déjà.</p>`;
  const r = salleChercheMateriel(q), pareil = r.liste.concat(r.connus).some(l => salleNomCle(l.nom) === salleNomCle(q));
  const connus = r.connus.map(c => `<button class="msarow" data-act="msaConnu" data-v="${esc(c.id)}">${msImgHTML(null)}<span class="grow"><b>${esc(c.nom)}</b><span class="msx">${c.n} exercice${c.n > 1 ? "s reliés tout seuls" : " relié tout seul"}</span></span><span class="mslink">Ajouter</span></button>`).join("");
  const deja = r.liste.map(l => `<div class="msarow msadeja">${msImgHTML(l)}<span class="grow"><b>${esc(l.nom)}</b><span class="msx">déjà dans ta liste · onglet ${esc(msaOngletNom(l.onglet))}</span></span></div>`).join("");
  const creer = pareil ? "" : `<div class="mslab">${connus ? "Sinon" : "Créer le tien"}</div><button class="msarow" data-act="msaCreer"><span class="msimg msplus" aria-hidden="true">＋</span><span class="grow"><b>Créer « ${esc(q)} »</b><span class="msx">avec ton nom, ta photo, tes exercices</span></span><span class="mslink">Ajouter</span></button>`;
  return `${connus ? `<div class="mslab">On connaît déjà</div>${connus}` : ""}${deja ? `<div class="mslab">Déjà dans ta liste</div>${deja}` : ""}${creer}`;
}
// 2. créer le sien (ou le modifier)
function msaFormHTML(a) {
  const noms = salleExNoms(a.ex), img = a.img !== undefined ? a.img : a.img0, ong = SALLE.onglets.some(o => o[0] === a.onglet) ? a.onglet : "machines";
  return `<div class="msa" data-u="muscu"><div class="row between"><button class="ghost small" data-act="msaBack">${a.id ? "Annuler" : "‹ Retour"}</button></div>
    <h2 class="msah">${a.id ? "Modifier ce matériel" : "Ajouter un matériel"}</h2>
    <label class="mslab" for="msaNom2">Nom</label><input id="msaNom2" value="${esc(a.nom || "")}" placeholder="Belt squat de ma salle" autocomplete="off" maxlength="60" enterkeyhint="done">
    <div class="mslab" id="msaOngLab">Où le ranger</div><div class="segtabs msaong" role="radiogroup" aria-labelledby="msaOngLab">${SALLE.onglets.map(([k, l]) => `<button role="radio" aria-checked="${k === ong}" class="${k === ong ? "on" : ""}" data-act="msaOnglet" data-v="${k}">${l}</button>`).join("")}</div>
    <div class="mslab">Photo</div><div class="msaphoto">${msImgHTML({ perso: true, img })}<span class="grow xs mut">Facultatif. Sans photo, une image neutre.</span>${img ? `<button class="linkbtn msaret" data-act="msaPhotoDel">Retirer</button>` : ""}<label class="linkbtn mslink msafile">${img ? "Changer" : "Ajouter"}<input type="file" accept="image/*" data-msfile="1" hidden></label></div>
    <div class="mslab">Tu fais quoi avec ?</div>
    ${noms.length ? `<div class="chips msachips">${noms.map(x => `<button class="chip on" data-act="msaExDel" data-v="${esc(x.id)}" aria-label="Retirer ${esc(x.nom)}">${esc(x.nom)} <span aria-hidden="true">✕</span></button>`).join("")}</div>` : `<p class="xs mut" style="margin:0">Aucun exercice pour l'instant (facultatif).</p>`}
    <div class="msaliens"><button class="linkbtn mslink" data-act="msaExos">+ Choisir des exercices</button><span class="mut" aria-hidden="true">·</span><button class="linkbtn mslink" data-act="msaCxNew">+ Créer un exercice</button></div>
    <p class="cxerr sm" role="alert">${esc(a.err || "")}</p>
    <button class="msok msasave" data-act="msaSave">${a.id ? "Enregistrer" : "Ajouter à ma salle"}</button>
    ${!a.id ? "" : a.del ? `<div class="msadelq" role="alertdialog" aria-label="Supprimer ce matériel"><p class="sm" style="margin:0 0 8px"><b>Supprimer « ${esc(a.nom)} » ?</b> Tes exercices et tes séries ne changent pas.</p><div class="row"><button class="sec grow" data-act="msaDelNo">Non</button><button class="grow" style="background:var(--red)" data-act="msaDelOk">Oui, supprimer</button></div></div>`
      : `<button class="linkbtn msadel" data-act="msaDelArm">Supprimer ce matériel</button>`}</div>`;
}
// 2 bis. choisir des exercices de l'app (la même recherche que « Ajouter un exercice »)
function msaResHTML(a) {
  const { items, stats } = exAddData(), sel = new Set(a.ex), q = (a.q || "").trim();
  const tous = exSearch(items, { q, tab: "all" }, stats), res = q ? tous.slice(0, 40) : items.filter(x => sel.has(x.id)).concat(tous.filter(x => !sel.has(x.id)).slice(0, 30));
  if (!res.length) return `<p class="sm mut" style="margin:14px 2px">Aucun exercice trouvé. Tu peux le créer avec « + Créer un exercice ».</p>`;
  return res.map(x => { const o = sel.has(x.id); return `<button class="msarow msaex${o ? "" : " off"}" role="checkbox" aria-checked="${o}" data-act="msaExTog" data-v="${esc(x.id)}"><span class="grow"><b>${esc(x.name)}</b>${x.sub ? `<span class="msx">${esc(x.sub)}</span>` : ""}</span><span class="mschk" aria-hidden="true">${o ? MS_COCHE : ""}</span></button>`; }).join("");
}
function msaExosHTML(a) {
  const n = salleExNoms(a.ex).length;
  return `<div class="msa msa-haut" data-u="muscu"><div class="row between"><button class="ghost small" data-act="msaExosOk">‹ Retour</button><button class="sec small" data-act="msaExosOk" id="msaExN">C'est bon${n ? " · " + n : ""}</button></div>
    <h2 class="msah">Tu fais quoi avec ?</h2><input id="msaQ" type="search" value="${esc(a.q || "")}" placeholder="Chercher un exercice" autocomplete="off" aria-label="Chercher un exercice">
    <div id="msaRes" class="msares">${msaResHTML(a)}</div></div>`;
}
function msaSheet() {
  const a = S.msa; if (!a) return "";
  if (a.pas === "exos") return msaExosHTML(a);
  if (a.pas === "form") return msaFormHTML(a);
  return `<div class="msa msa-haut" data-u="muscu"><div class="row between"><h2 class="msah" style="margin:0">Ajouter un matériel</h2><button class="ghost small" data-act="msaClose">Fermer</button></div>
    <label class="mslab" for="msaNom">Nom</label><input id="msaNom" value="${esc(a.nom || "")}" placeholder="Machine à mollets, belt squat…" autocomplete="off" maxlength="60" enterkeyhint="done">
    <div id="msaSug">${msaSugHTML(a)}</div></div>`;
}
// la feuille « Ajouter un matériel » (ou le « Nouvel exercice » ouvert depuis elle) est-elle à l'écran ? L'app iPhone cache alors sa pastille
// « séance en cours », qui couvrait le champ « Nom » (bridge.ts)
function msaOuvert() { return !!S.sheet && (S.sheet === msaSheet || (S.sheet === cxSheet && !!(S.cx && S.cx.msa))); }
// fin de la feuille : on revient d'où l'on venait (« Nouvel exercice », l'étape « Ton matériel » du questionnaire, ou Profil › Ma salle)
function msaFin(nouveau) {
  const a = S.msa; S.msa = null; if (!a) { closeSheet(); return; }
  if (a.cx && S.cx) { if (nouveau) S.cx.mats = (S.cx.mats || []).filter(x => x !== nouveau).concat([nouveau]); openSheet(cxSheet); return; }
  if (a.retour) openSheet(a.retour); else { closeSheet(); if (S.tab === "masalle") msDraw(); }
  // une ligne vient d'être ajoutée : elle est en haut de son onglet, on la montre
  if (nouveau) { const sh = $(".sheet"); if (sh) sh.scrollTop = 0; else if (S.tab === "masalle") window.scrollTo(0, 0); }
}
// une photo choisie → une petite image (240 × 192, recadrée au centre), en texte, pour le document de la personne
function msaPetite(file) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { try { const W = 240, H = 192, c = document.createElement("canvas"); c.width = W; c.height = H;
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); URL.revokeObjectURL(u); res(c.toDataURL("image/jpeg", 0.72)); } catch (e) { URL.revokeObjectURL(u); rej(e); } };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("image")); }; im.src = u; });
}
document.addEventListener("change", ev => { const el = ev.target; if (!el || !el.dataset || !el.dataset.msfile) return; const f = el.files && el.files[0]; el.value = ""; const a = S.msa; if (!f || !a) return;
  msaPetite(f).then(u => { if (S.msa !== a || !MSA_IMG_OK(u)) return; /* entre-temps on a fermé, ou ouvert un autre matériel (n° 8) */ msaLire(); S.msa.img = u; renderSheet(); }).catch(() => toast("Cette photo n'a pas pu être lue.")); });
// le clavier reste ouvert pendant qu'on tape : on ne redessine que les propositions, jamais le champ
document.addEventListener("input", ev => { const el = ev.target, a = S.msa; if (!a || !el || !el.id) return;
  if (el.id === "msaNom") { a.nom = el.value; const s = document.getElementById("msaSug"); if (s) s.innerHTML = msaSugHTML(a); }
  else if (el.id === "msaNom2") { a.nom = el.value; if (a.err) { a.err = ""; const e = document.querySelector(".msa .cxerr"); if (e) e.textContent = ""; } }
  else if (el.id === "msaQ") { a.q = el.value; const r = document.getElementById("msaRes"); if (r) r.innerHTML = msaResHTML(a); } });
Object.assign(ACT, {
  // depuis la liste : « Il manque quelque chose ? Ajouter › » et « Modifier » d'une ligne ajoutée
  msAjout: () => { const st = msSt(); S.msa = msaNouveau({ onglet: st.onglet, lieu: st.lieu, retour: S.sheet || null }); openSheet(msaSheet); const i = document.getElementById("msaNom"); if (i) i.focus(); },
  msEdit: el => { const l = salleLigne(el.dataset.v), st = msSt(); if (!l || !l.perso) return;
    S.msa = msaNouveau({ pas: "form", id: l.id, nom: l.nom, onglet: l.onglet, img0: MSA_IMG_OK(l.img) ? l.img : "", ex: l.ex.slice(), lieu: st.lieu, retour: S.sheet || null }); openSheet(msaSheet); },
  msaClose: () => msaFin(),
  // « On connaît déjà » : un toucher, la ligne est créée (cochée dans ce lieu) et ses exercices sont reliés
  msaConnu: el => { const a = S.msa; if (!a) return; const r = salleMatSave({ k: el.dataset.v }, a.lieu, a.cx); if (r.error) { toast(r.error); return; }
    const l = salleLigne(r.id), n = salleExNoms(l.ex).length; if (S.ms) S.ms.onglet = l.onglet; msaFin(r.id); toast(`« ${l.nom} » est dans ta liste · ${n} exercice${n > 1 ? "s reliés" : " relié"}`); },
  msaCreer: () => { const a = S.msa; if (!a) return; msaLire(); a.nom = (a.nom || "").trim(); a.pas = "form"; a.err = ""; a.onglet = a.onglet || "machines"; renderSheet(); },
  msaBack: () => { const a = S.msa; if (!a) return; if (a.id) { msaFin(); return; } msaLire(); a.pas = "nom"; a.err = ""; renderSheet(); },
  msaOnglet: el => { const a = S.msa; if (!a) return; msaLire(); a.onglet = el.dataset.v; renderSheet(); },
  msaPhotoDel: () => { const a = S.msa; if (!a) return; msaLire(); a.img = ""; renderSheet(); },
  // retirer un exercice relié (et les variantes de la même fiche : trois variantes « Dips machine » = une seule étiquette)
  msaExDel: el => { const a = S.msa; if (!a) return; msaLire(); const k = salleExCle(el.dataset.v); a.ex = a.ex.filter(id => id !== el.dataset.v && salleExCle(id) !== k); renderSheet(); },
  msaExos: () => { const a = S.msa; if (!a) return; msaLire(); a.pas = "exos"; a.q = ""; S.exItems = null; renderSheet(); const sh = $(".sheet"); if (sh) sh.scrollTop = 0; },
  msaExTog: el => { const a = S.msa; if (!a) return; const id = el.dataset.v, o = !a.ex.includes(id); a.ex = o ? a.ex.concat([id]) : a.ex.filter(x => x !== id);
    el.classList.toggle("off", !o); el.setAttribute("aria-checked", o); el.querySelector(".mschk").innerHTML = o ? MS_COCHE : ""; const n = salleExNoms(a.ex).length, b = document.getElementById("msaExN"); if (b) b.textContent = "C'est bon" + (n ? " · " + n : ""); },
  msaExosOk: () => { const a = S.msa; if (!a) return; a.pas = "form"; renderSheet(); },
  // « + Créer un exercice » : le formulaire « Nouvel exercice » ; l'exercice créé revient ici, déjà relié
  msaCxNew: () => { const a = S.msa; if (!a) return; msaLire(); if (a.cx && S.cx && !S.cx.msa) a.cx0 = S.cx; // rendu au retour (msaRetourCx)
    S.cx = { name: "", add: false, eq: a.onglet === "materiel" ? null : "machine", sec: [], secSet: false, mt: null, note: "", more: false, msa: true }; openSheet(cxSheet); },
  msaSave: () => { const a = S.msa; if (!a) return; msaLire();
    const r = salleMatSave({ id: a.id || undefined, nom: a.nom, onglet: a.onglet, ex: a.ex, img: a.img }, a.lieu, a.cx); if (r.error) { a.err = r.error; renderSheet(); return; }
    const l = salleLigne(r.id), modif = !!a.id; if (S.ms) S.ms.onglet = l.onglet; msaFin(modif ? null : r.id); toast(modif ? "Matériel modifié" : `« ${l.nom} » est dans ta liste, coché ${lieuNom(a.lieu, 2)}`); },
  msaDelArm: () => { const a = S.msa; if (!a) return; msaLire(); a.del = true; renderSheet(); const sh = $(".sheet"); if (sh) sh.scrollTop = sh.scrollHeight; },
  msaDelNo: () => { const a = S.msa; if (!a) return; a.del = false; renderSheet(); },
  msaDelOk: () => { const a = S.msa; if (!a || !a.id) return; salleMatDel(a.id); msaFin(); toast("Matériel supprimé. Tes exercices et tes séries ne changent pas."); },
  // dans « Nouvel exercice » : relier l'exercice à un de ses ajouts, ou en ajouter un
  cxMat: el => { const c = S.cx; if (!c) return; const id = el.dataset.v, a = c.mats || []; c.mats = a.includes(id) ? a.filter(x => x !== id) : a.concat([id]); renderSheet(); },
  cxMatAdd: () => { const c = S.cx; if (!c) return; c.name = $("#cxName")?.value ?? c.name; c.note = $("#cxNote")?.value ?? c.note; S.msa = msaNouveau({ cx: true, lieu: lieuDuJour(), onglet: "machines" }); openSheet(msaSheet); const i = document.getElementById("msaNom"); if (i) i.focus(); },
});
// retour du « Nouvel exercice » ouvert par « + Créer un exercice » : on retrouve le matériel en cours, et le « Nouvel exercice » d'où l'on
// venait reprend sa place (avant, il était écrasé et perdu — relecture du 12/12, n° 1)
function msaRetourCx() { const a = S.msa; S.cx = (a && a.cx0) || null; if (a) a.cx0 = null; openSheet(msaSheet); }
// toucher à côté de la feuille : on revient d'un pas, au lieu de tout fermer et de perdre le matériel en cours (relecture du 12/12, n° 3) —
// pendant « Choisir des exercices » : retour au formulaire ; sur le « Nouvel exercice » ouvert d'ici : retour au matériel ; sinon comme « Fermer »
(function () { const bg0 = ACT.closeSheetBg; ACT.closeSheetBg = function (el, ev) {
  if (ev && ev.target === el && S.msa) {
    if (S.sheet === cxSheet && S.cx && S.cx.msa) { msaRetourCx(); return; }
    if (S.sheet === msaSheet) { if (S.msa.pas === "exos") ACT.msaExosOk(); else msaFin(); return; }
  }
  return bg0.apply(this, arguments); }; })();
// ---------- dans l'autre sens (cahier § 18.5) : « Nouvel exercice » propose d'abord « Mes ajouts » ----------
// Ajouté d'ici, comme la ligne « Ma salle » du Profil : le formulaire (ui.js) et son enregistrement (actions.js) ne changent pas.
(function () {
  if (typeof cxSheet !== "function") return;
  const cx0 = cxSheet, A = '<div class="xs mut" style="margin:10px 0 4px">Matériel</div>', B = '<details class="cxmore"';
  cxSheet = function () {
    const h = cx0.apply(this, arguments), c = S.cx; if (!c || c.musOpen || c.msa || !h.includes(A) || !h.includes(B)) return h; // venu de « Ajouter un matériel » : il sera relié à ce matériel-là
    if (c.mats === undefined) c.mats = c.id ? (salleLiens()[c.id] || []).slice() : [];
    const P = sallePerso(), on = id => c.mats.includes(id);
    const mes = !P.length ? "" : `<div class="xs mut" style="margin:10px 0 4px">Matériel · mes ajouts</div><div class="chips cxmats">${P.map(l => `<button class="chip ${on(l.id) ? "on" : ""}" aria-pressed="${on(l.id)}" data-act="cxMat" data-v="${esc(l.id)}">${esc(l.nom)}</button>`).join("")}</div>`;
    const t = mes + `<div class="xs mut" style="margin:10px 0 4px">Matériel${P.length ? " · la liste" : ""}</div>`; // () => … : un nom avec « $ » reste tel quel (n° 9)
    return h.replace(A, () => t).replace(B, () => `<button class="linkbtn mslink cxmatadd" data-act="cxMatAdd">+ Ajouter un matériel</button>` + B);
  };
  const cs0 = ACT.cxSave; ACT.cxSave = function () {
    const c = S.cx, avant = new Set(Object.keys(customEx())), r = cs0.apply(this, arguments);
    if (!c || S.cx) return r;                                                 // une erreur : le formulaire est resté ouvert
    const C = customEx(), id = c.id || Object.keys(C).find(k => !avant.has(k)); if (!id) return r;
    if (c.msa) { if (S.msa) { if (!S.msa.ex.includes(id)) S.msa.ex.push(id); msaRetourCx(); } return r; }
    if (Array.isArray(c.mats)) salleLier(id, c.mats);
    return r;
  };
  const cc0 = ACT.cxCancel; ACT.cxCancel = function () { const c = S.cx; if (c && c.msa && S.msa) { msaRetourCx(); return; } return cc0.apply(this, arguments); };
})();
