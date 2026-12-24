// ===================== FIN DE SÉANCE « BIEN JOUÉ ! » ET PARTAGER UNE CARTE : LES ÉCRANS (24/12/2026) =====================
// 1) « Terminer » → la séance est enregistrée par finishW, comme avant ; PUIS « Bien joué ! » la relit par son identifiant : cet écran ne
//    l'écrit jamais (ni perdue, ni enregistrée deux fois, même si on recharge la page ou si on touche deux fois).
// 2) « Partager » : 1 à 3 cartes, fond Couleur ou Transparent, « Format et infos » replié. 3) « Terminé » : l'onglet Séance.
// Pas d'écran imposé pour une séance fermée toute seule ou notée après coup : « Partager » est dans ⋯, sur la page de la séance.
// Dans l'app iPhone (inExpo), ces deux écrans sont natifs : src/screens/fin-seance et src/screens/partager.
// Règles : cartes.js ; dessin : cartedessin.js et un fichier par modèle de carte.
const finLb = () => typeof uW === "function" && uW() === "lb";
// tout ce qu'il faut pour les cartes, lu dans la séance enregistrée et celles d'avant (jamais le poids du corps, la salle ni les calories)
function crData(id) {
  const w = id && Store.get(id); if (!w || w.live) return null;
  const old = pgDone().filter(x => x._id !== id && x.start < w.start), ids = new Set((w.ex || []).map(e => e.id)), P = {}, wk = weekKey(new Date(w.start));
  old.forEach(x => (x.ex || []).forEach(e => { if (ids.has(e.id)) (P[e.id] = P[e.id] || []).push(...statSets(e).map(s => Object.assign({}, s, { d: x.start }))); }));
  const nx = progNext(), tot = x => crTotals((x.ex || []).map(e => ({ id: e.id, mt: mtOf(e.id), sets: statSets(e) }))).vol;
  return { id, name: w.name || "Séance", day: fmtDay(dateKey(new Date(w.start))), now: Date.now(), lb: finLb(), durMs: mfKnown(w) ? sxDurMs(w, w.end) : null, n: old.length + 1,
    first: old.length ? Math.min(...old.map(x => x.start)) : w.start, max: old.length ? Math.max(...old.map(tot)) : null, week: old.filter(x => weekKey(new Date(x.start)) === wk).length + 1, next: nx ? { name: nx.name, rest: nx.rest == null ? null : nx.rest } : null,
    ex: (w.ex || []).map(e => ({ id: e.id, name: getEx(e.id).name, mt: mtOf(e.id), sets: statSets(e), all: P[e.id] ? crBests(P[e.id]) : null, year: P[e.id] ? crBests(P[e.id], w.start - 365 * 864e5) : null })) };
}
// choix gardés dans le profil (suivent sur le téléphone et le web) : { m (modèle), sq, tr, hide, show, who }
const crOpts = () => Object.assign({ sq: false, tr: false, hide: false, show: false, who: "", m: "" }, profile().card || {});
const crSetOpts = o => setProfileKeys({ card: Object.assign(crOpts(), o) });
const crWho = o => (o.show ? String(o.who || "").trim().slice(0, 24) : "");
const crDraw = (c, o) => cdCard(c, { m: o.m, sq: o.sq, tr: o.tr, who: crWho(o) });

// ---------- « Bien joué ! » ----------
const FIN_ICO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7L12 2.6 16.5 7M6 11H5v10h14V11h-1"/></svg>';
const finStar = '<svg class="finstar" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>';
// le chiffre en grand : dessiné par le modèle choisi, sinon écrit
const finPic = c => { const m = cdModele(crOpts().m); return m.hero ? `<div class="findisc" aria-hidden="true">${cdSvg(m.hero(c))}</div>` : `<div class="finbig">${esc(c.big)} <small>${esc(c.unit)}</small></div>`; };
function viewFin() {
  const d = S.fin && crData(S.fin.id); if (!d) { S.tab = "workout"; return viewWorkout(); } // retirée entre-temps (autre appareil)
  const F = crFin(d), H = F.hero, solo = `<div class="finbtns"><button class="finok" data-act="finEnd">Terminé</button></div>`;
  if (F.empty) return `<div class="finp" data-u="muscu"><div class="finsup">${esc(F.sup)}</div><h1 class="finh">Séance enregistrée</h1><div class="card finfigs"><div><span>Aucune série notée cette fois.</span></div></div>${F.next ? `<p class="finnext">${esc(F.next)}</p>` : ""}</div>${solo}`;
  return `<div class="finp" data-u="muscu"><div class="finsup">${esc(F.sup)}</div><h1 class="finh">Bien joué !</h1>
    <div class="finhero">${finPic(H.card)}<div class="finkt ${H.card.gold ? "gold" : ""}">${esc(H.t)}</div><div class="finn">${esc(H.name)}</div>${H.sub ? `<div class="fins">${esc(H.sub)}</div>` : ""}</div>
    <div class="card finfigs">${F.figs.map(x => `<div><b>${esc(x.v)}</b><span>${esc(x.u)}</span></div>`).join("")}</div>
    ${F.more ? `<button class="card finmore" data-act="finRecs">${finStar}<span class="grow">${esc(F.more)}</span><span class="mut">Voir ›</span></button>` : ""}
    ${F.next ? `<p class="finnext">${esc(F.next)}</p>` : ""}</div>
    <div class="finbtns"><button class="finshare" data-act="finShare">${FIN_ICO}Partager</button><button class="finok" data-act="finEnd">Terminé</button></div>`;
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
const crAlt = c => [c.top, `${c.big} ${c.unit}`, c.name, c.l1, c.l2, c.old].filter(Boolean).join(", ");
const ptCards = () => { const d = S.pt && crData(S.pt.id); return d ? crCards(d, { hide: crOpts().hide }) : []; };
function viewPartage() {
  const L = ptCards(), o = crOpts(); if (!L.length) { S.tab = S.pt && S.pt.from === "histw" ? "histw" : "workout"; return S.tab === "histw" ? viewHistW() : viewWorkout(); }
  const p = S.pt; p.i = Math.min(p.i || 0, L.length - 1);
  const seg = (k, on, txt) => `<button role="radio" aria-checked="${on}" class="${on ? "on" : ""}" data-act="ptSet" data-k="${k}">${txt}</button>`;
  return `<div class="ptp" data-u="muscu"><div class="pttop"><button class="mfback" data-act="ptBack">‹ Retour</button><b>Partager</b><span></span></div>
    <div class="ptcar ${o.sq ? "sq" : ""} ${CD_MODELES.length > 1 ? "mod" : ""}" id="ptCar" tabindex="0" aria-label="Cartes à partager : glisse pour changer">${L.map(c => `<div class="ptit ${o.tr ? "tr" : ""}">${cdSvg(crDraw(c, o), `role="img" aria-label="${esc(crAlt(c))}"`)}</div>`).join("")}</div>
    <div class="ptdots">${L.length > 1 ? L.map((c, i) => `<button class="${i === p.i ? "on" : ""}" data-act="ptGo" data-i="${i}" aria-label="Carte ${i + 1} sur ${L.length}"><i></i></button>`).join("") : ""}</div>
    ${CD_MODELES.length > 1 ? `<div class="ptmod" role="radiogroup" aria-label="Modèle">${CD_MODELES.map(m => `<button role="radio" aria-checked="${m === cdModele(o.m)}" class="${m === cdModele(o.m) ? "on" : ""}" data-act="ptMod" data-m="${esc(m.id)}">${esc(m.name)}</button>`).join("")}</div>` : ""}
    <div class="finseg" role="radiogroup" aria-label="Fond">${seg("coul", !o.tr, "Couleur")}${seg("tr", o.tr, "Transparent")}</div>
    <button class="ptfmt" data-act="ptFmt"><span>Format et infos</span><span class="mut">${o.sq ? "Carré" : "Story"} ›</span></button></div>
    <div class="finbtns"><button class="finok" data-act="ptShare">${FIN_ICO}${crFileOk() ? "Partager" : "Enregistrer l’image"}</button></div>`;
}
function ptFmtSheet() {
  const o = crOpts(), tg = (k, on, txt) => `<div class="ptrow"><span>${txt}</span><button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${txt}" data-act="ptSet" data-k="${k}"><i></i></button></div>`;
  return `<div data-u="muscu"><h2 style="margin:0 0 14px">Format et infos</h2>
    <div class="finseg" role="radiogroup" aria-label="Format"><button role="radio" aria-checked="${!o.sq}" class="${o.sq ? "" : "on"}" data-act="ptSet" data-k="story">Story</button><button role="radio" aria-checked="${o.sq}" class="${o.sq ? "on" : ""}" data-act="ptSet" data-k="sq">Carré</button></div>
    ${tg("hide", !o.hide, "Montrer mes charges")}${tg("show", o.show, "Montrer mon nom")}
    ${o.show ? `<label class="mfrow" for="ptWho"><span>Nom</span><input id="ptWho" data-input="ptWho" maxlength="24" autocomplete="off" placeholder="Écrit sur la carte" value="${esc(o.who)}"></label>` : ""}
    <p class="xs mut">Ton choix est gardé pour la prochaine fois. Ton poids, ta salle et tes calories ne sont jamais sur la carte.</p>
    <button class="ghost" style="width:100%" data-act="closeSheet">Fermer</button></div>`;
}
// l'image est préparée d'avance : le partage du téléphone n'accepte de s'ouvrir que juste après le toucher
let ptPng = { key: "", p: null };
function ptImage() {
  const c = ptCards()[S.pt ? S.pt.i || 0 : 0]; if (!c) return Promise.reject(new Error("image")); const g = crDraw(c, crOpts()), key = JSON.stringify(g);
  if (ptPng.key !== key) { const p = cdPng(g); ptPng = { key, p }; p.catch(() => { if (ptPng.p === p) ptPng = { key: "", p: null }; }); } return ptPng.p;
}
let ptT = 0;
function ptAfter() { // après chaque dessin : la carte où l'on était, puis l'image préparée
  const car = document.getElementById("ptCar"); if (!car || !S.pt) return; const go = i => { const e = car.children[i]; if (e) car.scrollLeft = e.offsetLeft - (car.clientWidth - e.offsetWidth) / 2; }; go(S.pt.i);
  car.addEventListener("scroll", () => { const mid = car.scrollLeft + car.clientWidth / 2; let b = 0, bd = 1e9; [...car.children].forEach((e, i) => { const x = Math.abs(e.offsetLeft + e.offsetWidth / 2 - mid); if (x < bd) { bd = x; b = i; } });
    if (b !== S.pt.i) { S.pt.i = b; document.querySelectorAll(".ptdots button").forEach((e, i) => e.classList.toggle("on", i === b)); warm(); } }, { passive: true });
  const warm = () => { clearTimeout(ptT); ptT = setTimeout(() => { if (S.tab === "partage") ptImage().catch(() => {}); }, 350); }; warm();
}
function ptOpen(id, from) { S.pt = { id, from, i: 0, y: window.scrollY }; S.sheet = null; S.tab = "partage"; render(); window.scrollTo(0, 0); }

let ptBusy = false;
Object.assign(ACT, {
  finRecs: () => openSheet(finRecSheet),
  finShare: () => { if (S.fin) ptOpen(S.fin.id, "fin"); },
  finEnd: () => { // « Terminé » : l'onglet Séance, puis le message d'avant (kcal, prochaines séances mises à jour) et la voix du coach
    const f = S.fin; S.fin = null; S.sheet = null; S.tab = "workout"; render(); window.scrollTo(0, 0); if (!f) return; if (f.msg) toast(f.msg);
    if (f.voice) setTimeout(() => { if (!S.sheet && S.tab !== "fin" && voiceDue()) openSheet(voiceSheet); }, 2700); },
  ptBack: () => { const p = S.pt || {}; S.sheet = null; S.tab = p.from || "workout"; render(); window.scrollTo(0, p.y || 0); },
  ptGo: el => { const car = document.getElementById("ptCar"), e = car && car.children[+el.dataset.i]; if (e) car.scrollTo({ left: e.offsetLeft - (car.clientWidth - e.offsetWidth) / 2, behavior: "smooth" }); },
  ptFmt: () => openSheet(ptFmtSheet),
  ptSet: el => { const k = el.dataset.k, o = crOpts(); crSetOpts(k === "tr" ? { tr: true } : k === "coul" ? { tr: false } : k === "sq" ? { sq: true } : k === "story" ? { sq: false } : { [k]: !o[k] }); render(); },
  ptMod: el => { crSetOpts({ m: el.dataset.m }); render(); },
  ptShare: async () => {
    if (ptBusy) return; ptBusy = true; const c = ptCards()[S.pt.i || 0];
    try {
      const b = await ptImage(), name = `muscu-${c.k}.png`, f = new File([b], name, { type: "image/png" });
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
  // les messages d'enregistrement attendent « Terminé » (sinon ils passent par-dessus la récompense) : rien n'est perdu
  const t0 = toast; let grab = null;
  toast = function (m) { const f = grab || (S.tab === "fin" ? S.fin : null); if (!f) return t0(m); const h = "Séance enregistrée 💪"; f.msg = f.msg && m.startsWith(h) ? f.msg + m.slice(h.length) : m; };
  const fw0 = ACT.finishW;
  ACT.finishW = function () {
    const w0 = liveWorkout(); if (!w0 || inExpo() || w0.past) return fw0.apply(this, arguments); // séance passée notée après coup : comme avant
    const f = { id: w0._id, msg: "", voice: false }; let r; grab = f; try { r = fw0.apply(this, arguments); } finally { grab = null; }
    const w = Store.get(f.id); if (!w || w.live) { if (f.msg) t0(f.msg); return r; }
    f.voice = voiceDue(); S.fin = f; S.sheet = null; S.tab = "fin"; render(); window.scrollTo(0, 0); return r;
  };
  const r0_ = render; render = function () { const r = r0_.apply(this, arguments); if (S.tab === "partage") ptAfter(); return r; };
})();
if (typeof NAV_OF !== "undefined") Object.assign(NAV_OF, { fin: "workout", partage: "workout" });
if (typeof DS_UNIV === "object" && DS_UNIV) Object.assign(DS_UNIV, { fin: "muscu", partage: "muscu" });
