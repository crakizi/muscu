// ===================== FIN DE SÉANCE « BIEN JOUÉ ! » ET PARTAGER UNE CARTE : LES ÉCRANS (24/12/2026) =====================
// 1) « Terminer » → la séance est enregistrée par finishW, comme avant ; PUIS « Bien joué ! » la relit par son identifiant : cet écran ne
//    l'écrit jamais, il range seulement la carte gagnée à part (ni perdue, ni enregistrée deux fois, même si on recharge la page ou si on touche deux fois).
// 2) « Partager » : 1 à 3 cartes, fond Couleur ou Transparent, « Format et infos » replié. 3) « Terminé » : l'onglet Séance.
// Pas d'écran imposé pour une séance fermée toute seule ou notée après coup : « Partager » est dans ⋯, sur la page de la séance.
// Dans l'app iPhone (inExpo), ces deux écrans sont natifs : src/screens/fin-seance et src/screens/partager.
// Règles : cartes.js, cartetirage.js (quelle carte, quels textes) ; dessin : cartedessin.js et un fichier par modèle de carte.
const finLb = () => typeof uW === "function" && uW() === "lb";
const crMus = id => { const x = getEx(id); return (x.focus || x.prim || []).map(m => (MUSCLES[m] || [])[1]).filter(Boolean); }; // muscles principaux
// tout ce qu'il faut pour les cartes, lu dans la séance enregistrée et celles d'avant (jamais le poids du corps, la salle ni les calories)
function crData(id) {
  const w = id && Store.get(id); if (!w || w.live) return null;
  const old = pgDone().filter(x => x._id !== id && x.start < w.start), ids = new Set((w.ex || []).map(e => hjKey(e.id))), P = {}, wk = weekKey(new Date(w.start));
  old.forEach(x => (x.ex || []).forEach(e => { const k = hjKey(e.id); if (ids.has(k)) (P[k] = P[k] || []).push(...statSets(e).map(s => Object.assign({}, s, { d: x.start }))); }));
  const nx = progNext(), un = id => (w.ex.find(e => hjKey(e.id) === hjKey(id)) || { id }).id; // les deux lignes dans la même séance : un seul exercice
  return { id, name: w.name || "Séance", vu: seaVu(w.name || "Séance"), day: fmtDay(dateKey(new Date(w.start))), now: Date.now(), lb: finLb(), durMs: mfKnown(w) ? sxDurMs(w, w.end) : null, n: old.length + 1, last: old.length ? Math.max(...old.map(x => x.start)) : null, start: w.start,
    first: old.length ? Math.min(...old.map(x => x.start)) : w.start, week: old.filter(x => weekKey(new Date(x.start)) === wk).length + 1, next: nx ? { name: nx.name, rest: nx.rest == null ? null : nx.rest } : null,
    ex: (w.ex || []).map(e => ({ id: un(e.id), name: getEx(e.id).name, mt: mtOf(e.id), mus: crMus(e.id), sets: statSets(e), all: P[hjKey(e.id)] ? crBests(P[hjKey(e.id)]) : null, year: P[hjKey(e.id)] ? crBests(P[hjKey(e.id)], w.start - 365 * 864e5) : null })) };
}
// choix gardés dans le profil (suivent sur le téléphone et le web) : { m (modèle), sq, tr, bw, hide, show, who, np (« Couleur » : la carte sans ma photo, qui reste gardée) }
const crOpts = () => { const c = profile().card || {}, o = { who: String(c.who || ""), m: String(c.m || "") }; ["sq", "tr", "bw", "hide", "show", "np"].forEach(k => { o[k] = !!c[k]; }); return o; }; // vrai ou faux, jamais un texte (sauvegarde piégée, 24/12)
const crSetOpts = o => setProfileKeys({ card: Object.assign(crOpts(), o) });
const crWho = o => (o.show ? String(o.who || "").trim().slice(0, 24) : "");
// la carte dans la langue de l'appli : traduite avant le dessin (tailles, retours à la ligne et image partagée suivent) ; son nom d'appli ne se traduit pas
if (typeof crLangue === "function") crLangue(s => (typeof I18N !== "undefined" && I18N.chain.length ? i18nTr(s, I18N.chain, I18N.lang).replace(/\u200c/g, "") : s)); // un nom tapé n'est pas traduit, et son signe invisible ne va pas sur l'image
// la couverture porte toujours le personnage (kettleimg.js) : plus de photo dessus (31/12/2026), les photos sont avec la séance (souvenirs.js)
const crDraw = (c, o) => cdCard(c, { m: o.m, sq: o.sq, tr: o.tr, bw: o.bw, who: crWho(o), photo: null, ill: typeof KETTLE === "object" ? KETTLE.seance : null });

// ---------- la collection ----------
// Une carte gagnée = un petit document à part, « card-<identifiant de la séance> » : { k, t, p, at, o } (style : couv, textes des anciens styles, gagnée le, ouverte le). La
// séance n'est jamais changée, la carte est redessinée à partir d'elle. Séance corrigée : sa carte suit. Séance supprimée : sa carte n'est plus
// montrée, mais le document reste (« Annuler » la suppression la fait revenir). Suit la synchro et la sauvegarde comme le reste.
const ckGet = id => Store.get("card-" + id);
const ckList = () => Store.ids("card-").map(k => ({ id: k.slice(5), c: Store.get(k), w: Store.get(k.slice(5)) })).filter(x => x.w && !x.w.live && (x.w.ex || []).some(e => statSets(e).length)).sort((a, b) => a.w.start - b.w.start);
function ckWin(id) { // à la fin d'une séance ; déjà gagnée (séance rouverte puis finie) : la même carte
  const d = crData(id); if (!d) return null; if (ckGet(id)) return ckGet(id); const c = crTirage(d, ckList().filter(x => x.w.start < d.start).map(x => x.c)); if (!c) return null;
  Store.set("card-" + id, Object.assign(c, { at: Date.now() })); return ckGet(id);
}
const ckOpen = id => { const c = ckGet(id); if (c && !c.o) Store.set("card-" + id, Object.assign({}, c, { o: Date.now() })); };
const ckPic = (id, f) => { const d = crData(id), o = crOpts(), c = d && crGagne(d, ckGet(id), o); return c ? cdSvg(crDraw(c, Object.assign({}, o, { tr: false }, f)), `role="img" aria-label="${esc(crAlt(c))}"`) : ""; };
const CK_BAG = '<svg viewBox="0 0 120 150" aria-hidden="true"><path d="M12 14l8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6v122l-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6z" fill="currentColor"/><path d="M12 30h96M12 120h96" stroke="var(--card)" stroke-width="2.5" opacity=".6"/></svg>'; // pochette provisoire
// Progrès › Séances › « Mes cartes »
const albumRowHTML = () => { const n = ckList().length; return n ? `<button class="card finmore" data-act="album">${finStar}<span class="grow">Mes cartes</span><span class="mut">${n} ›</span></button>` : ""; };
function albumHTML() {
  const L = ckList().reverse(), N = S.albN || 12;
  return `<div data-u="muscu">${pgHead("Mes cartes")}<div class="ckgrid">${L.slice(0, N).map(x => `<button class="ckit" data-act="ckTap" data-v="${esc(x.id)}">${x.c.o ? ckPic(x.id, { sq: false }) : `<span class="ckbag">${CK_BAG}<b>À ouvrir</b></span>`}<span class="xs mut">${esc(seaVu(x.w.name || "Séance"))} · ${fmtDay(dateKey(new Date(x.w.start)))}</span></button>`).join("")}</div>
    ${L.length > N ? `<button class="ghost" style="width:100%" data-act="albMore">Voir les ${L.length - N} autres</button>` : ""}</div>`;
}

// ---------- « Bien joué ! » ----------
const FIN_ICO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7L12 2.6 16.5 7M6 11H5v10h14V11h-1"/></svg>';
const finStar = '<svg class="finstar" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>';
// Le bilan (28/12, refait le 31/12/2026) : 1) « Ta séance » avec « Séance enregistrée » et « Annuler » pendant 10 secondes ; 2) « Continuer » : la
// carte seule, Partager et Terminé. Le record, la durée, les séries et les kilos sont sur la carte.
// 1) « Ta séance » : ses photos, un petit mot, ses records, ce qu'il restait. Rien n'est obligatoire : « Continuer » suffit. La séance est déjà enregistrée.
// « Qui peut voir » viendra ici quand Amis sera ouvert (lot D) : aujourd'hui, tout reste sur l'appareil.
function finTaHTML(d, n, undo) {
  const T = crTotals(d.ex), sub = [`<span>${esc(d.vu)}</span>`, d.durMs ? `<span>${fmtDurMin(d.durMs)}</span>` : "", `<span>${T.sets} série${T.sets > 1 ? "s" : ""}</span>`].filter(Boolean).join(", ");
  const recs = n ? `<button class="frhead" data-act="finRecs"><b class="grow">Tes records</b><span class="frn">${n} ›</span></button>` : "", rest = fsRestHTML();
  return `<div class="finp finta" data-u="muscu"><h1 class="finh">Ta séance</h1><p class="finsous">${sub}</p>${svnHTML(S.fin.id, true)}${recs || rest ? `<div class="frest ${S.fin.open ? "open" : ""}">${recs}${rest}</div>` : ""}</div>
    ${undo}<div class="finbtns"><button class="finok" data-act="finNext">Continuer</button></div>`;
}
function viewFin() {
  const d = S.fin && crData(S.fin.id); if (!d) { S.tab = "workout"; return viewWorkout(); } // retirée entre-temps (autre appareil)
  const F = crFin(d), won = ckGet(S.fin.id), undo = typeof fsUndoHTML === "function" ? fsUndoHTML() : "";
  if (F.empty) return `<div class="finp" data-u="muscu"><h1 class="finh">${Store.full ? "Séance finie" : "Séance enregistrée"}</h1><div class="card finfigs"><div><span>Aucune série notée cette fois.</span></div></div></div>${undo}<div class="finbtns"><button class="finok" data-act="finEnd">Terminé</button></div>`;
  if (S.fin.step !== "carte") return finTaHTML(d, crRecords(d).length, undo);
  return `<div class="finp" data-u="muscu"><h1 class="finh">Bien joué !</h1>
    ${won ? `<div class="fincard">${ckPic(S.fin.id)}</div>` : ""}
  </div>
    ${undo}<div class="finbtns"><button class="finshare" data-act="finShare">${FIN_ICO}Partager</button><button class="finok" data-act="finEnd">Terminé</button></div>`;
}
// tous les records de la séance, avant → après (ce que montre aussi « Records du jour » sur iPhone)
function finRecSheet() {
  const d = S.fin && crData(S.fin.id); if (!d) return ""; const R = crRecords(d);
  return `<div data-u="muscu"><h2 style="margin:0 0 10px">Records de la séance</h2>${R.map(r => `<div class="finrec"><div class="finrn">${r.medal === "gold" ? "🥇" : "🥈"} <b>${esc(r.name)}</b></div>
    <div class="xs mut">${esc(r.label)} · ${r.medal === "gold" ? "tous les temps" : "meilleur de l’année"}</div>
    <div class="finba">${r.before ? `<span class="mut">${esc(crSerieTxt(r.before, r.mt, d.lb))}${r.before.d ? ` (${fmtDay(dateKey(new Date(r.before.d))).replace(/^\S+ /, "")})` : ""}</span><span class="mut">→</span>` : ""}<b>${esc(crSerieTxt(r.after, r.mt, d.lb))}</b><span class="finup">${esc(crGapTxt(r, d.lb))}</span></div></div>`).join("")}
    <button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Fermer</button></div>`;
}

// ---------- « Partager » ----------
const crFileOk = () => { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/png" })], "x.png", { type: "image/png" })] })); } catch (e) { return false; } };
const crAlt = c => [c.top, `${c.big} ${c.unit}`.trim(), c.name, c.l1, c.l2, c.old].filter(Boolean).join(", ");
// la couverture de la séance (crPartage). Séance jamais « gagnée » (importée, ancienne, notée après coup) : une couverture aussi, sans entrer
// dans la collection
const ptCards = () => { const d = S.pt && crData(S.pt.id); if (!d) return []; const c = ckGet(S.pt.id), o = { hide: crOpts().hide }; return crPartage(d, c, !c || !!c.o, o); };
function viewPartage() {
  const L = ptCards(), o = crOpts(); if (!L.length) { S.tab = S.pt && S.pt.from === "histw" ? "histw" : "workout"; return S.tab === "histw" ? viewHistW() : viewWorkout(); }
  const p = S.pt; p.i = Math.min(p.i || 0, L.length - 1);
  const cv = L[p.i].k === "couv", seg = (k, on, txt, cl) => `<button role="radio" aria-checked="${on}" class="${on ? "on" : ""} ${cl || ""}" data-act="ptSet" data-k="${k}">${txt}</button>`;
  return `<div class="ptp ${cv ? "cv" : ""}" data-u="muscu"><div class="pttop"><button class="mfback" data-act="ptBack">‹ Retour</button><b>Partager</b><span></span></div>
    <div class="ptcar ${o.sq ? "sq" : ""} ${ctMisDeCote.montrer && cdLibres().length > 1 ? "mod" : ""}" id="ptCar" tabindex="0" aria-label="${L.length > 1 ? "Cartes à partager : glisse pour changer" : "Carte à partager"}">${L.map(c => `<div class="ptit ${o.tr ? "tr" : ""}">${cdSvg(crDraw(c, o), `role="img" aria-label="${esc(crAlt(c))}"`)}</div>`).join("")}</div>
    ${L.length > 1 ? `<div class="ptdots">${L.map((c, i) => `<button class="${i === p.i ? "on" : ""}" data-act="ptGo" data-i="${i}" aria-label="Carte ${i + 1} sur ${L.length}"><i></i></button>`).join("")}</div>` : `<div class="ptun"></div>`}
    ${ctMisDeCote.montrer && cdLibres().length > 1 ? `<div class="ptmod" role="radiogroup" aria-label="Modèle">${cdLibres().map(m => `<button role="radio" aria-checked="${m === cdModele(o.m)}" class="${m === cdModele(o.m) ? "on" : ""}" data-act="ptMod" data-m="${esc(m.id)}">${esc(m.name)}</button>`).join("")}</div>` : ""}
    <div class="finseg" role="radiogroup" aria-label="Fond">${seg("coul", !o.tr && !(cv && o.bw), "Couleur", o.tr ? "" : "onx")}${seg("bw", !o.tr && o.bw, "Noir et blanc", "cvo")}${seg("tr", o.tr, "Transparent")}</div>
    <div class="cptwo"><button class="ptfmt" data-act="ptFmt">Format et infos ›</button></div></div>
    <div class="finbtns"><button class="finok" data-act="ptShare">${FIN_ICO}${crFileOk() ? "Partager" : "Enregistrer l’image"}</button></div>`;
}
function ptFmtSheet() {
  const o = crOpts(), tg = (k, on, txt) => `<div class="ptrow"><span>${txt}</span><button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${txt}" data-act="ptSet" data-k="${k}"><i></i></button></div>`;
  return `<div data-u="muscu"><h2 style="margin:0 0 14px">Format et infos</h2>
    <div class="finseg" role="radiogroup" aria-label="Format"><button role="radio" aria-checked="${!o.sq}" class="${o.sq ? "" : "on"}" data-act="ptSet" data-k="story">Story</button><button role="radio" aria-checked="${o.sq}" class="${o.sq ? "on" : ""}" data-act="ptSet" data-k="sq">Carré</button></div>
    ${tg("hide", !o.hide, "Montrer mes charges")}${tg("show", o.show, "Montrer mon nom")}
    ${o.show ? `<label class="mfrow" for="ptWho"><span>Nom</span><input id="ptWho" data-input="ptWho" maxlength="24" autocomplete="off" placeholder="Écrit sur la carte" value="${esc(o.who)}"></label>` : ""}
    <p class="xs mut">Ton choix est gardé pour la prochaine fois. Ton poids, ta salle et tes calories ne sont jamais sur la carte. </p>
    <button class="ghost" style="width:100%" data-act="closeSheet">Fermer</button></div>`;
}
// l'image est préparée d'avance : le partage du téléphone n'accepte de s'ouvrir que juste après le toucher
let ptPng = { key: "", p: null };
function ptImage() {
  const c = ptCards()[S.pt ? S.pt.i || 0 : 0]; if (!c) return Promise.reject(new Error("image")); const o = crOpts(); if (S.pt.from === "fin") o.tr = false; // la fin de séance montre la carte en couleur (ckPic) : on partage ce qu'on voit
  const g = crDraw(c, o), key = JSON.stringify(g);
  if (ptPng.key !== key) { const p = cdPng(g); ptPng = { key, p }; p.catch(() => { if (ptPng.p === p) ptPng = { key: "", p: null }; }); } return ptPng.p;
}
let ptT = 0;
function ptAfter() { // après chaque dessin : la carte où l'on était, puis l'image préparée
  const car = document.getElementById("ptCar"); if (!car || !S.pt) return; const go = i => { const e = car.children[i]; if (e) car.scrollLeft = e.offsetLeft - (car.clientWidth - e.offsetWidth) / 2; }; go(S.pt.i);
  car.addEventListener("scroll", () => { const mid = car.scrollLeft + car.clientWidth / 2; let b = 0, bd = 1e9; [...car.children].forEach((e, i) => { const x = Math.abs(e.offsetLeft + e.offsetWidth / 2 - mid); if (x < bd) { bd = x; b = i; } });
    if (b !== S.pt.i) { S.pt.i = b; document.querySelectorAll(".ptdots button").forEach((e, i) => e.classList.toggle("on", i === b)); car.parentNode.classList.toggle("cv", (ptCards()[b] || {}).k === "couv"); warm(); } }, { passive: true });
  const warm = () => { clearTimeout(ptT); ptT = setTimeout(() => { if (S.tab === "partage") ptImage().catch(() => {}); }, 350); }; warm();
}
function ptOpen(id, from, i) { S.pt = { id, from, i: i || 0, y: window.scrollY }; S.sheet = null; S.tab = "partage"; render(); window.scrollTo(0, 0); }

let ptBusy = false;
Object.assign(ACT, {
  finOpen: () => { if (!S.fin) return; ckOpen(S.fin.id); render(); window.scrollTo(0, 0); },
  album: () => { S.albN = 12; S.progSub = "cartes"; render(); window.scrollTo(0, 0); },
  albMore: () => { S.albN = (S.albN || 12) + 12; render(); },
  ckTap: el => { const id = el.dataset.v; ckOpen(id); if (inExpo()) { render(); if (window.MUSCU_CARDS) toNative({ type: "cards", id, own: 1 }); } else ptOpen(id, "progress", 1); },
  finRecs: () => openSheet(finRecSheet),
  finNext: () => { if (!S.fin) return; svnClavier(); svnFlushAll(); S.fin.step = "carte"; render(); window.scrollTo(0, 0); fsNew = performance.now(); }, // « Terminé » arrive au même endroit : un double toucher ne doit pas quitter ; « Annuler » reste jusqu'au bout de ses 10 secondes
  // « Partager » ouvre directement le partage du téléphone (28/12/2026) ; l'image est déjà prête (finseance.js)
  finShare: () => { if (!S.fin) return; if (typeof fsUndoOff === "function") fsUndoOff(); S.pt = { id: S.fin.id, from: "fin", i: 0, y: 0 }; ACT.ptShare(); },
  finEnd: () => { // « Terminé » : l'accueil (la carte « c'est fait ! » y dit la séance enregistrée), puis la voix du coach
    const f = S.fin; if (typeof fsUndoOff === "function") fsUndoOff(); S.fin = null; S.pt = null; S.sheet = null; ACT.tab({ dataset: { v: "home" } }); if (!f) return;
    if (f.voice) setTimeout(() => { if (!S.sheet && S.tab !== "fin" && voiceDue()) openSheet(voiceSheet); }, 2700); },
  ptBack: () => { const p = S.pt || {}; S.sheet = null; S.tab = p.from || "workout"; render(); window.scrollTo(0, p.y || 0); },
  ptGo: el => { const car = document.getElementById("ptCar"), e = car && car.children[+el.dataset.i]; if (e) car.scrollTo({ left: e.offsetLeft - (car.clientWidth - e.offsetWidth) / 2, behavior: "smooth" }); },
  ptFmt: () => openSheet(ptFmtSheet),
  ptSet: el => { const k = el.dataset.k, o = crOpts(); crSetOpts(k === "tr" ? { tr: true } : k === "bw" ? { tr: false, bw: true } : k === "coul" ? (document.querySelector(".ptp.cv") ? { tr: false, bw: false } : { tr: false }) : k === "sq" ? { sq: true } : k === "story" ? { sq: false } : { [k]: !o[k] }); render(); },
  ptMod: el => { crSetOpts({ m: el.dataset.m }); render(); },
  ptShare: async () => {
    if (ptBusy) return; ptBusy = true; const c = ptCards()[S.pt.i || 0];
    try {
      const b = await ptImage(), name = `${crNom().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "seance"}-${c.k}.png`, f = new File([b], name, { type: "image/png" });
      if (crFileOk()) { try { await navigator.share({ files: [f] }); } catch (e) { if (e && e.name !== "AbortError") toast("Touche encore « Partager »"); } }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Image enregistrée dans tes téléchargements"); }
    } catch (e) { toast("L’image n’a pas pu être créée. Réessaie."); } finally { ptBusy = false; } },
  // ⋯ de la page d'une séance terminée (toutes : importée, notée après coup, fermée toute seule, modifiée)
  mfShare: el => { const id = el.dataset.v; closeSheet(); if (inExpo()) toNative({ type: "cards", id }); else ptOpen(id, "histw"); }
});
document.addEventListener("change", ev => { const el = ev.target; if (el && el.dataset && el.dataset.input === "ptWho") { crSetOpts({ who: el.value.trim().slice(0, 24) }); render(); } });
// « Partager » proposé : au moins une série ; dans l'app iPhone, seulement si l'app installée sait l'ouvrir
const mfCanShare = id => { const w = Store.get(id); return !!(w && !w.live && (w.ex || []).some(e => statSets(e).length) && (!inExpo() || window.MUSCU_CARDS)); };

// ---------- branchements ----------
(function () {
  // les messages d'enregistrement ne passent pas par-dessus la récompense (fin de la séance, ou case de « Ce qu'il restait » qui la rejoue : fsJ) ;
  // ceux qui répondent à un toucher du bilan (partage, image, photo) se montrent
  const t0 = toast; let grab = null;
  toast = function (m) { if (Store.full && String(m).startsWith("Séance enregistrée")) m = "Pas encore enregistrée : stockage de l'appareil plein."; const f = grab || (S.tab === "fin" && fsJ ? S.fin : null); if (!f) return t0(m); const h = "Séance enregistrée 💪"; f.msg = f.msg && m.startsWith(h) ? f.msg + m.slice(h.length) : m; };
  const fw0 = ACT.finishW;
  ACT.finishW = function () {
    const w0 = liveWorkout(); if (!w0 || inExpo() || w0.past) return fw0.apply(this, arguments); // séance passée notée après coup : comme avant
    const f = { id: w0._id, msg: "", voice: false }; let r; grab = f; try { r = fw0.apply(this, arguments); } finally { grab = null; }
    const w = Store.get(f.id); if (!w || w.live) { if (f.msg) t0(f.msg); return r; }
    f.voice = voiceDue(); ckWin(f.id); ckOpen(f.id); S.fin = f; S.sheet = null; S.tab = "fin"; render(); window.scrollTo(0, 0); return r;
  };
  const ps0 = progSubHTML; progSubHTML = function (sub) { return sub === "cartes" ? albumHTML() : ps0.apply(this, arguments); };
  const r0_ = render; render = function () { const r = r0_.apply(this, arguments); if (S.tab === "partage") ptAfter(); svnTailles(); return r; };
})();
if (typeof NAV_OF !== "undefined") Object.assign(NAV_OF, { fin: "workout", partage: "workout" });
if (typeof DS_UNIV === "object" && DS_UNIV) Object.assign(DS_UNIV, { fin: "muscu", partage: "muscu" });
