// ===================== HUILE DE CUISSON (Nutrition, nuit du 19/12, décision de Vuthy : Q50 C · Q51 B · Q52 A) =====================
// Sous un aliment CUIT nature de la base, la fiche d'ajout montre une ligne « 🫒 Huile · Moyen   +120 kcal › » déjà remplie :
// on appuie juste sur « Ajouter » (le bouton montre le total avec l'huile). Toucher la ligne ouvre le curseur à 5 crans.
// Une seule information par cran (remarque de Vuthy) : le mot (Rien… Très gras), les kcal une seule fois ; les cuillères
// seulement dans « Autre quantité ». Jamais de rouge, aucun mot qui juge.
// Données : l'huile est une vraie ligne du journal (src « huile »), liée à son aliment (parent.oilK = huile.oilOf) ;
// effacer l'aliment efface son huile. Habitude par famille, compteur « Rien » et réglage : profile.oil (synchronisé, hors ligne).
// Seulement écrit quand la personne ajoute ou touche un réglage, jamais tout seul.
// « var » et non « const » : le 1er dessin de l app (actions.js) a lieu avant ce fichier ; typeof d une « const » pas encore créée plante.
var OIL_WORDS = ["Rien", "Un peu", "Moyen", "Beaucoup", "Très gras"];
// kcal de chaque cran : huile 40 / 120 / 240 / 360 (1 c. à café, 1, 2, 3 c. à soupe), beurre ≈ 100 la c. à soupe, spray ≈ 5 la pulvérisation
// valeurs pour 100 g : Anses, Table Ciqual 2025 (huile d'olive vierge extra 17270, beurre doux 16400)
var OIL_OLIVE = { kcal: 899, p: 0.25, c: 0, f: 99.9, satfat: 15.2, salt: 0 };
var OIL_T = {
  huile: { l: "Huile", nom: "Huile d'olive", ico: "🫒", kc: [0, 40, 120, 240, 360], per100: OIL_OLIVE },
  beurre: { l: "Beurre", nom: "Beurre", ico: "🧈", kc: [0, 33, 100, 200, 300], per100: { kcal: 753, p: 0.63, c: 0.71, f: 83, satfat: 60, salt: 0.04 } },
  spray: { l: "Spray", nom: "Huile en spray", ico: "🫒", kc: [0, 5, 10, 20, 30], per100: OIL_OLIVE }
};
var OIL_C = [["poele", "Poêle"], ["friture", "Friture"], ["four", "Four / air fryer"]];
var OIL_FOUR = 0.5; // four / air fryer : environ la moitié de la poêle (à valider, V234)
var OIL_U = [["cc", "c. à café"], ["cs", "c. à soupe"], ["g", "g"]];
// « Autre quantité » ouvert sans quantité : on part du cran choisi (Moyen = 1 c. à soupe…), en cuillères ; spray en grammes
var OIL_LQ = [{ n: 0, u: "cs" }, { n: 1, u: "cc" }, { n: 1, u: "cs" }, { n: 2, u: "cs" }, { n: 3, u: "cs" }];
function oilQFrom(set) { if (set.q) return set.q; const l = Math.max(0, Math.min(4, +set.l || 0)); return set.t === "spray" ? { n: Math.round(OIL_T.spray.kc[l] / 9 * 10) / 10, u: "g" } : Object.assign({}, OIL_LQ[l]); }
var OIL_RIEN_MAX = 3; // « Rien » 3 fois de suite → proposer « Ne plus proposer »

var oilN = s => String(s || "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// le gras est déjà compté : le nom dit la cuisson grasse. « grillé/poêlé » et « sauté/poêlé » de la table officielle = sans matière
// grasse (vérifié dans les valeurs : poulet grillé/poêlé 2 g de lipides, cru 1,5 g) → la ligne reste (V232)
var OIL_GRAS = /\b(frit|frite|frites|frits|friture|pane|panee|panes|panees|rissolee?s?|prefrite?s?|chips|confite?s?|beignets?|tempura|gratine?e?s?|gratin|cuisinee?s?|huile|beurre|graisse|saindoux|margarine)\b/;
var OIL_POELE = /\b(poelee?s?|sautee?s?)\b/;
function oilGrasNom(name) {
  const n = oilN(name);
  if (OIL_GRAS.test(n.replace(/sans matiere grasse/g, ""))) return true;
  if (/matiere grasse/.test(n.replace(/sans matiere grasse/g, ""))) return true;
  return OIL_POELE.test(n.replace(/(grillee?s?|sautee?s?)\/poelee?s?/g, "").replace(/sans matiere grasse/g, ""));
}
// plat préparé, conserve, produit tout prêt : le gras (s'il y en a) est déjà dans ses valeurs → pas de ligne (relecture du 19/12, V272)
var OIL_PREP = /\b(appertisee?s?|conserves?|preemballee?s?|en sauce|sauces?|dauphines?|duchesses?|noisettes?|wedges|potatoes|croquettes?|nuggets?|cordon bleu|farcie?s?|brouillee?s?|omelettes?|purees?|compotes?|coulis|concentre|plats? (cuisines?|prepares?))\b/;
// lipides pour 100 g au-dessus desquels le gras est déjà là (V271, à valider) : végétaux cuits nature ≤ 3 g dans la table
// (pois chiche 3 g), plats tout prêts au-dessus (wedges 5,8, noisette 6,6, pâte à pizza 7,1) ; viandes et poissons gras
// nature jusqu'à ~19 g (saumon 13,5, steak haché 20 % 19,2), au-dessus surtout peau, travers, bacon (21 à 43 g)
var OIL_F_VEG = 5, OIL_F_ANI = 20;
var OIL_VEG = { legume: 1, legumineuse: 1, feculent: 1, pdt: 1, fruit: 1 };
function oilPrep(f) {
  if (OIL_PREP.test(oilN(f.name))) return true;
  const b = oilBaseOf(f), fam = b ? b.fam : null;
  // fruits cuits (compote, pomme rôtie, rhubarbe, fruits mijotés) : pas de ligne (V273) ; le plantain reste un féculent
  if (fam === "fruit" && !/plantain/.test(oilN(f.name))) return true;
  const veg = fam ? !!OIL_VEG[fam] : ["legume", "feculent"].includes(oilFam(f)), lip = +(f.per100 && f.per100.f);
  return lip > (veg ? OIL_F_VEG : OIL_F_ANI);
}
// la fiche de la base derrière un aliment (récent, ancien nom de l'app)
function oilBaseOf(f) {
  if (!f) return null;
  if (f.fam != null && f.etat != null) return f;
  if (typeof AL === "undefined" || !AL.byName) return null;
  const b = AL.byName.get(f.name); if (b) return b;
  const o = typeof alSameFood === "function" ? alSameFood(f.name)[0] : null; return o ? AL.byName.get(o) || null : null;
}
// famille pour l'habitude (Q51 B : viande, poisson, œufs, légumes, féculents…)
var OIL_FAM = { viande: "viande", volaille: "viande", charcuterie: "viande", poisson: "poisson", oeuf: "oeuf", legume: "legume", fruit: "legume", feculent: "feculent", pdt: "feculent", legumineuse: "feculent" };
function oilFam(f) {
  const b = oilBaseOf(f); if (b && OIL_FAM[b.fam]) return OIL_FAM[b.fam];
  const n = oilN(f && f.name);
  if (/poulet|dinde|boeuf|porc|veau|agneau|steak|canard|lapin|jambon/.test(n)) return "viande";
  if (/saumon|thon|cabillaud|poisson|crevette|merlu|colin|sardine|truite/.test(n)) return "poisson";
  if (/\boeufs?\b/.test(n)) return "oeuf";
  if (/\briz\b|pates|semoule|quinoa|boulgour|lentille|pois chiche|haricot|pomme de terre|patate/.test(n)) return "feculent";
  return "autre";
}
// bouilli / cuit à l'eau (Q50 C) : départ « Rien »
function oilBoiled(f) {
  const n = oilN(f && f.name), b = oilBaseOf(f);
  if (/bouilli|cuite? a l'eau|cuits? a l'eau|cuites? a l'eau|vapeur|poche|\bdurs?\b|haricot/.test(n)) return true;
  if (b && (b.fam === "feculent" || b.fam === "legumineuse" || b.fam === "pdt")) return true; // pommes de terre, patate douce, manioc, taro… (relecture du 19/12)
  if (/plantain|pommes? de terre|patates?|manioc|taro\b|igname/.test(n)) return true;
  return !b && /\briz\b|pates|semoule|quinoa|boulgour|lentille|pois chiche/.test(n);
}
var oilKey = f => oilFam(f) + (oilBoiled(f) ? "-eau" : "");
function oilCfg() { const o = (Store.get("profile", {}) || {}).oil; return o && typeof o === "object" ? o : {}; }
function oilSetCfg(fn) { const pr = clone(Store.get("profile", {}) || {}) || {}; const o = Object.assign({ hab: {} }, pr.oil || {}); o.hab = Object.assign({}, o.hab || {}); fn(o); pr.oil = o; Store.set("profile", pr); }
var OIL_NO_SRC = /^(off|perso|recette|plan|batch|ia|estim|rapide|huile)$/;
// la ligne est-elle proposée pour cet aliment ? (CUIT nature de la base, pas scanné, pas de marque, pas une recette, pas d'huile dedans)
function oilShow(f) {
  if (!f || !f.name || !f.per100 || oilCfg().off) return false;
  if (f.brand || f.barcode || f.oilOf) return false;
  const src = f.src === "récent" ? f.osrc || "" : f.src || "";
  if (OIL_NO_SRC.test(src)) return false;
  if (typeof alInfo !== "function" || alInfo(f).etat !== "cuit") return false;
  return !oilGrasNom(f.name) && !oilPrep(f);
}
function oilDefault(f) {
  const h = (oilCfg().hab || {})[oilKey(f)];
  if (h && OIL_T[h.t]) return { t: h.t, l: h.q ? null : Math.max(0, Math.min(4, +h.l || 0)), c: OIL_C.some(c => c[0] === h.c) ? h.c : "poele", q: h.q ? { n: +h.q.n || 0, u: h.q.u } : null };
  return { t: "huile", l: oilBoiled(f) ? 0 : 2, c: "poele", q: null };
}
// friture : ce que l'aliment absorbe = écart de lipides entre sa version frite et celle-ci (même table), sinon « Beaucoup » (V233)
function oilFritF(f) {
  const b = oilBaseOf(f); if (!b || typeof AL === "undefined" || !AL.foods) return null;
  if (b._fritF !== undefined) return b._fritF;
  const head = oilN(b.name.split(",")[0]).trim(); let best = null;
  AL.foods.forEach(x => { if (x === b || x.fam !== b.fam) return; const n = oilN(x.name); if (oilN(x.name.split(",")[0]).trim() !== head) return;
    if (!/\b(frit|frite|frits|frites)\b/.test(n) || /pane|beignet|prefrit/.test(n)) return; if (!best) best = x; });
  const d = best && best.per100.f != null && b.per100.f != null ? best.per100.f - b.per100.f : null;
  return (b._fritF = d > 0 ? Math.round(d * 100) / 100 : null);
}
// kcal d'une cuillère pour l'unité choisie
var oilUnitKcal = (t, u) => { const T = OIL_T[t === "spray" ? "huile" : t] || OIL_T.huile; return u === "cc" ? T.kc[1] : u === "cs" ? T.kc[2] : T.per100.kcal / 100; };
// calcul : kcal, grammes de matière grasse, valeurs pour 100 g, nom de la ligne du journal
function oilCalc(f, g, set) {
  set = set || {}; let T = OIL_T[set.t] || OIL_T.huile, kcal;
  if (set.c === "friture") {
    T = OIL_T.huile; const fr = oilFritF(f);
    kcal = fr != null ? fr * (+g || 0) / 100 * T.per100.kcal / 100 : T.kc[3];
  } else {
    kcal = set.q ? (+set.q.n || 0) * oilUnitKcal(set.t, set.q.u) : T.kc[Math.max(0, Math.min(4, +set.l || 0))];
    if (set.c === "four") kcal *= OIL_FOUR;
  }
  kcal = Math.max(0, kcal);
  return { kcal: Math.round(kcal), g: kcal / (T.per100.kcal / 100), per100: T.per100, nom: set.c === "friture" ? "Huile de friture" : T.nom, ico: T.ico };
}
var oilNum = n => String(Math.round(n * 10) / 10).replace(".", ",");
// la seule information du cran : le mot, ou la quantité choisie dans « Autre quantité »
function oilWord(set) {
  if (!set) return "";
  if (set.c === "friture") return "friture";
  const w = set.q ? `${oilNum(+set.q.n || 0)} ${(OIL_U.find(u => u[0] === set.q.u) || OIL_U[2])[1]}` : OIL_WORDS[Math.max(0, Math.min(4, +set.l || 0))];
  return set.c === "four" ? w + " · four" : w;
}
var oilLineLabel = set => `${(OIL_T[set.t] || OIL_T.huile).l} · ${oilWord(set)}`;
// ligne du journal : « 🫒 Huile d'olive · Moyen »
function oilEntryLabel(e) { const set = e.oil || {}; return `${e.name}${e.oil ? " · " + oilWord(set) : ""}`; }
var oilIco = e => ((e.oil && OIL_T[e.oil.c === "friture" ? "huile" : e.oil.t]) || OIL_T.huile).ico;
var oilClean = set => ({ t: OIL_T[set.t] ? set.t : "huile", l: set.q || set.c === "friture" ? null : Math.max(0, Math.min(4, +set.l || 0)), c: OIL_C.some(c => c[0] === set.c) ? set.c : "poele", q: set.q && set.c !== "friture" ? { n: Math.max(0, Math.round((+set.q.n || 0) * 10) / 10), u: OIL_U.some(u => u[0] === set.q.u) ? set.q.u : "cs" } : null });

// ---------- écrire ----------
// ligne d'huile liée à l'aliment (rien si 0 kcal)
function oilEntryFor(parent, f, g, set) {
  const c = oilCalc(f, g, set); if (!(c.kcal > 0)) return null;
  return Object.assign(makeEntry({ name: c.nom, per100: c.per100, src: "huile" }, c.g, parent.meal || ""), { oilOf: parent.oilK, oil: oilClean(set), t: (parent.t || Date.now()) - 1 });
}
function oilAttach(d, parent, f, g, set) {
  if (!set || !oilShow(f)) return null;
  const c = oilCalc(f, g, set); if (!(c.kcal > 0)) return null;
  parent.oilK = parent.oilK || uid();
  const e = oilEntryFor(parent, f, g, set); if (e) d.entries.push(e); return e;
}
// habitude par famille (Q51 B) et compteur « Rien » (seulement pour ce qui n'est pas cuit à l'eau : le riz nature ne compte pas)
function oilCommit(f, set, opt) {
  if (!set || !oilShow(f)) return;
  const k = oilKey(f), cur = (oilCfg().hab || {})[k], s = oilClean(set), zero = oilCalc(f, 100, s).kcal === 0;
  const same = cur && JSON.stringify(oilClean(cur)) === JSON.stringify(s);
  const R = oilCfg().rien || 0, rien = opt && opt.edit ? R : oilBoiled(f) ? R : zero ? R + 1 : 0;
  if (same && rien === R) return;
  oilSetCfg(o => { o.hab[k] = s; o.rien = rien; });
}
var oilAskStop = f => oilShow(f) && !oilBoiled(f) && (oilCfg().rien || 0) >= OIL_RIEN_MAX;
function oilStop(off) { oilSetCfg(o => { o.off = !!off; o.rien = 0; }); }
function oilKeep() { oilSetCfg(o => { o.rien = 0; }); }

// ---------- journal : chaque huile sous son aliment ----------
// oils liées à leur aliment (même clé ; si un aliment a été copié deux fois, la n-ième huile va au n-ième aliment)
function oilPairs(es) {
  const kids = {}, linked = new Set(), byK = {};
  (es || []).forEach(e => { if (e.oilK && e.src !== "huile") (byK[e.oilK] = byK[e.oilK] || []).push(e); });
  const used = {};
  (es || []).forEach(o => { if (!o.oilOf || !byK[o.oilOf]) return; const i = used[o.oilOf] || 0, p = byK[o.oilOf][i % byK[o.oilOf].length]; used[o.oilOf] = i + 1;
    (kids[p.id] = kids[p.id] || []).push(o); linked.add(o.id); });
  return { kids, linked };
}
var oilMain = es => { const P = oilPairs(es); return es.filter(e => !P.linked.has(e.id)); };
var oilKidsOf = (e, es) => oilPairs(es || day(S.day).entries || []).kids[e.id] || [];
// à effacer avec l'aliment : ses huiles
function oilDropIds(es, id) { return [id, ...((oilPairs(es).kids[id]) || []).map(o => o.id)]; }
function oilRowHTML(o) {
  return `<div class="entry oilrow-j" data-act="editEntry" data-v="${esc(o.id)}" role="button" tabindex="0" aria-label="${esc(oilEntryLabel(o))}, ${r0(o.n.kcal)} kilocalories. Toucher pour modifier"><div class="grow xs"><span class="mut" aria-hidden="true">↳</span> ${oilIco(o)} ${esc(oilEntryLabel(o))}</div><div class="xs b">${r0(o.n.kcal)}</div></div>`;
}

// ---------- fiche d'ajout (web) ----------
function oilState() { const A = S.add, f = A && A.sel; if (!f || !oilShow(f)) return null; if (A.oilFor !== f) { A.oilFor = f; A.oil = oilDefault(f); } return A.oil; }
function oilTotals(f, g, set) { const n = scaleNutr(f.per100, g); if (set) { const c = oilCalc(f, g, set), o = scaleNutr(c.per100, c.g); NUTR_KEYS.forEach(k => { if (o[k] != null) n[k] = (n[k] || 0) + o[k]; }); } return n; }
function oilSelN() { const f = S.add.sel, g = +S.add.g || 0, n = oilTotals(f, g, oilState()); return `<b>${r0(n.kcal)} kcal</b> · P ${r1(n.p)} g · G ${r1(n.c)} g · L ${r1(n.f)} g`; }
function oilLineHTML() {
  const set = oilState(); if (!set) return "";
  const f = S.add.sel, c = oilCalc(f, +S.add.g || 0, set);
  const ask = oilAskStop(f) && !S.add.oilAskDone ? `<div class="oilask xs"><span class="mut">Tu mets souvent « Rien ».</span> <button class="ghost small" data-act="oilStopAsk">Ne plus proposer</button><button class="ghost small" data-act="oilKeepAsk">Garder</button></div>` : "";
  return `<button class="oilrow" id="oilRow" data-act="oilOpen" aria-label="${esc(oilLineLabel(set))}, plus ${c.kcal} kilocalories. Toucher pour changer"><span class="grow"><span aria-hidden="true">${(OIL_T[set.t] || OIL_T.huile).ico}</span> <b>${esc(oilLineLabel(set))}</b></span><span class="oilk">+${c.kcal} kcal ›</span></button>${ask}`;
}
var oilAddLabel = () => { const set = oilState(); if (!set) return "Ajouter"; const n = oilTotals(S.add.sel, +S.add.g || 0, set); return `Ajouter · ${r0(n.kcal)} kcal`; };
// quantité tapée : la ligne, le total et le bouton suivent (sans redessiner le champ, pour garder le clavier)
function oilLive() {
  if (!oilState()) return; const n = $("#selN"); if (n) n.innerHTML = oilSelN();
  const r = $("#oilRow"); if (r) { const tmp = document.createElement("div"); tmp.innerHTML = oilLineHTML(); const nr = tmp.querySelector("#oilRow"); if (nr) r.innerHTML = nr.innerHTML; }
  const b = $(".sheet [data-act=selAdd]"); if (b) b.textContent = oilAddLabel();
}

// ---------- panneau « Huile pour la cuisson » (fiche d'ajout et ligne du journal) ----------
var oilCur = () => S.oilEd ? S.oilEd.set : S.add && S.add.oil;
var oilCtx = () => S.oilEd ? { f: S.oilEd.f, g: S.oilEd.g } : { f: S.add.sel, g: +S.add.g || 0 };
function oilPanelHTML() {
  const set = oilCur(), { f, g } = oilCtx(), c = oilCalc(f, g, set), fr = set.c === "friture";
  const lv = set.q ? -1 : +set.l || 0, open = S.oilMore || {};
  const ed = !!S.oilEd;
  return `<div class="row between"><h2 style="margin:0"><span aria-hidden="true">${(OIL_T[fr ? "huile" : set.t] || OIL_T.huile).ico}</span> Huile pour la cuisson</h2>${ed ? `<button class="sec small" data-act="closeSheet">Fermer</button>` : ""}</div>
    ${fr ? "" : `<div class="segtabs" role="radiogroup" aria-label="Matière grasse">${Object.entries(OIL_T).map(([k, T]) => `<button class="${set.t === k ? "on" : ""}" role="radio" aria-checked="${set.t === k}" data-act="oilT" data-v="${k}">${T.l}</button>`).join("")}</div>`}
    ${fr ? `<p class="sm" style="margin:12px 0">L'app compte ce que l'aliment absorbe à la friture.</p>`
      : `<div class="oilslide${set.q ? " off" : ""}"><input type="range" min="0" max="4" step="1" value="${lv < 0 ? 2 : lv}" data-input="oilL" aria-label="Quantité de matière grasse" aria-valuetext="${esc(set.q ? oilWord(set) : OIL_WORDS[lv])}">
      <div class="oilwords" role="radiogroup" aria-label="Quantité de matière grasse">${OIL_WORDS.map((w, i) => `<button class="${lv === i ? "on" : ""}" role="radio" aria-checked="${lv === i}" data-act="oilL" data-v="${i}">${w}</button>`).join("")}</div></div>`}
    <div class="card oilopts">
      <button class="oilopt" data-act="oilMore" data-v="c" aria-expanded="${!!open.c}"><span class="grow">Cuisson</span><b>${esc((OIL_C.find(x => x[0] === set.c) || OIL_C[0])[1])} ▾</b></button>
      ${open.c ? `<div class="chips" style="margin:4px 0 8px">${OIL_C.map(([k, l]) => `<button class="chip ${set.c === k ? "on" : ""}" aria-pressed="${set.c === k}" data-act="oilC" data-v="${k}">${l}</button>`).join("")}</div>` : ""}
      ${fr ? "" : `<button class="oilopt" data-act="oilMore" data-v="q" aria-expanded="${!!(open.q || set.q)}"><span class="grow">Autre quantité</span><b>${set.q ? esc(oilWord(Object.assign({}, set, { c: "poele" }))) : "›"}</b></button>
      ${open.q || set.q ? `<div class="row oilq" style="gap:6px;margin:4px 0 6px"><button class="sec small" data-act="oilQ" data-v="-1" aria-label="Moins">−</button><b class="grow c${set.q ? "" : " mut"}" id="oilQv">${oilNum(+oilQFrom(set).n || 0)} ${esc((OIL_U.find(u => u[0] === oilQFrom(set).u) || OIL_U[2])[1])}</b><button class="sec small" data-act="oilQ" data-v="1" aria-label="Plus">+</button></div>
        <div class="segtabs" style="margin:0" role="radiogroup" aria-label="Unité">${OIL_U.map(([k, l]) => `<button class="${oilQFrom(set).u === k ? "on" : ""}" role="radio" aria-checked="${oilQFrom(set).u === k}" data-act="oilU" data-v="${k}">${l}</button>`).join("")}</div>` : ""}`}
    </div>
    <div class="row" style="margin-top:12px">${ed ? `<button class="sec grow" data-act="oilDel">Supprimer</button>` : ""}<button class="grow" id="oilOk" data-act="oilOk">OK · +${c.kcal} kcal</button></div>`;
}
var oilRefresh = () => renderSheet();
function oilEditSheet() { return oilPanelHTML(); }
document.addEventListener("input", ev => {
  const el = ev.target; if (!el || !el.dataset || el.dataset.input !== "oilL") return;
  const set = oilCur(); if (!set) return; set.l = +el.value; set.q = null;
  const { f, g } = oilCtx(); $$(".oilwords button").forEach((b, i) => { b.classList.toggle("on", i === set.l); b.setAttribute("aria-checked", String(i === set.l)); });
  el.setAttribute("aria-valuetext", OIL_WORDS[set.l]); const ok = $("#oilOk"); if (ok) ok.textContent = `OK · +${oilCalc(f, g, set).kcal} kcal`;
  const sl = $(".oilslide"); if (sl) sl.classList.remove("off");
});
document.addEventListener("change", ev => { const el = ev.target; if (el && el.dataset && el.dataset.input === "oilL" && S.sheet) renderSheet(); });

Object.assign(ACT, {
  oilOpen: () => { if (!oilState()) return; S.oilEd = null; S.add.oilEdit = true; S.oilMore = {}; renderSheet(); },
  oilT: el => { const s = oilCur(); s.t = el.dataset.v; if (s.q && s.t === "spray" && s.q.u !== "g") s.q.u = "g"; oilRefresh(); },
  oilL: el => { const s = oilCur(); s.l = +el.dataset.v; s.q = null; oilRefresh(); },
  oilC: el => { const s = oilCur(); s.c = el.dataset.v; if (s.c === "friture") s.q = null; oilRefresh(); },
  oilMore: el => { S.oilMore = S.oilMore || {}; S.oilMore[el.dataset.v] = !S.oilMore[el.dataset.v]; oilRefresh(); },
  oilQ: el => { const s = oilCur(); if (!s.q) s.q = oilQFrom(s); const st = s.q.u === "g" ? 1 : 0.5;
    s.q.n = Math.max(0, Math.min(s.q.u === "g" ? 200 : 20, Math.round(((+s.q.n || 0) + st * +el.dataset.v) * 10) / 10)); s.l = null; oilRefresh(); },
  oilU: el => { const s = oilCur(); if (!s.q) s.q = oilQFrom(s); if (s.q.u !== el.dataset.v) { const k = (+s.q.n || 0) * oilUnitKcal(s.t, s.q.u); s.q = { n: Math.round(k / oilUnitKcal(s.t, el.dataset.v) * (el.dataset.v === "g" ? 1 : 2)) / (el.dataset.v === "g" ? 1 : 2), u: el.dataset.v }; } s.l = null; oilRefresh(); },
  oilOk: () => {
    if (S.oilEd) { const E = S.oilEd; S.oilEd = null; oilSaveEdit(S.day, E.id, E.set); closeSheet(); return; }
    S.add.oilEdit = false; renderSheet();
  },
  oilDel: () => { const E = S.oilEd; S.oilEd = null; if (E) updDay(d => d.entries = d.entries.filter(x => x.id !== E.id)); closeSheet(); },
  oilStopAsk: () => { oilStop(true); S.add.oilFor = null; toast("L'huile n'est plus proposée. Tu peux la remettre dans Profil nutrition › Cuisson."); renderSheet(); },
  oilKeepAsk: () => { oilKeep(); S.add.oilAskDone = true; renderSheet(); },
  oilProfil: el => { oilStop(!el.checked); }
});
// modifier une huile du journal : mêmes réglages ; « Rien » l'efface ; l'habitude suit
function oilSaveEdit(k, id, set) {
  const d0 = day(k), es = d0.entries || [], o = es.find(x => x.id === id); if (!o) return false;
  const P = oilPairs(es); const pid = Object.keys(P.kids).find(p => P.kids[p].some(x => x.id === id)); const p = pid ? es.find(x => x.id === pid) : null;
  const f = p ? oilParentFood(p) : { name: "", per100: {} };
  const d = clone(d0); d.entries = d.entries || []; d.acts = d.acts || [];
  const i = d.entries.findIndex(x => x.id === id), c = oilCalc(f, p ? p.g : 0, set);
  if (!(c.kcal > 0)) d.entries.splice(i, 1);
  else { const ne = makeEntry({ name: c.nom, per100: c.per100, src: "huile" }, c.g, o.meal || ""); Object.assign(d.entries[i], ne, { id: o.id, t: o.t, oilOf: o.oilOf, oil: oilClean(set) }); }
  saveDay(k, d); if (p) oilCommit(f, set, { edit: true }); return true;
}
// l'aliment d'une ligne du journal, comme une fiche (pour la friture et l'habitude)
function oilParentFood(e) { return { name: e.name, per100: e.per100 || {}, src: e.src || "", osrc: e.src || "", brand: e.brand || "" }; }

// ---------- accroches ----------
(function () {
  const sel0 = ACT.selAdd, edit0 = ACT.editEntry, del0 = ACT.delEntry, save0 = ACT.saveEntry;
  ACT.selAdd = () => {
    const f = S.add.sel, set = oilState(); if (!set) return sel0();
    const g = +($("#gIn")?.value || S.add.g); if (!g) return;
    updDay(d => { const e = makeEntry(f, g, S.add.meal); d.entries.push(e); oilAttach(d, e, f, g, set); });
    oilCommit(f, set); const fx = fridgeConsume(f.name, g); const c = oilCalc(f, g, set);
    toast(`${f.name} ajouté${c.kcal ? ` · huile +${c.kcal} kcal` : ""}${fx ? " · retiré du frigo" : ""}`); S.add.sel = null; S.add.q = ""; S.add.oilEdit = false; closeSheet();
  };
  ACT.editEntry = el => { const e = (day(S.day).entries || []).find(x => x.id === el.dataset.v);
    if (e && e.src === "huile") { const es = day(S.day).entries || [], P = oilPairs(es), pid = Object.keys(P.kids).find(p => P.kids[p].some(x => x.id === e.id)), p = pid && es.find(x => x.id === pid);
      S.oilEd = { id: e.id, set: e.oil ? oilClean(e.oil) : { t: "huile", l: 2, c: "poele", q: null }, f: p ? oilParentFood(p) : { name: "", per100: {} }, g: p ? p.g : 0 }; S.oilMore = {}; openSheet(oilEditSheet); return; }
    return edit0(el); };
  ACT.delEntry = el => { const ids = new Set(oilDropIds(day(S.day).entries || [], el.dataset.v)); updDay(d => d.entries = d.entries.filter(x => !ids.has(x.id))); closeSheet(); };
  // le repas de l'aliment change : son huile suit
  ACT.saveEntry = el => { save0(el); const es = day(S.day).entries || [], p = es.find(x => x.id === el.dataset.v), kids = p ? oilKidsOf(p, es) : [];
    if (kids.length && kids.some(o => (o.meal || "") !== (p.meal || ""))) updDay(d => d.entries.forEach(x => { if (kids.some(o => o.id === x.id)) x.meal = p.meal || ""; })); };
})();

// ---------- Profil nutrition › Cuisson ----------
function oilProfileCard() {
  const on = !oilCfg().off;
  return `<div class="card"><h2>Cuisson</h2><label class="row" style="gap:10px"><input type="checkbox" data-act="oilProfil" ${on ? "checked" : ""} style="width:22px;height:22px"><span class="sm">Proposer l'huile de cuisson sous les aliments cuits</span></label>
    <p class="xs mut" style="margin:6px 0 0">Une ligne « Huile » déjà remplie avec ton habitude. Jamais sous un produit scanné, une recette ou un plat préparé.</p></div>`;
}
// pont de l'app iPhone : tout ce qu'il faut pour la ligne et le curseur (les calculs restent ceux-ci)
var oilTables = () => ({ four: OIL_FOUR, words: OIL_WORDS.slice(), cuissons: OIL_C.map(x => x.slice()), units: OIL_U.map(x => x.slice()),
  types: Object.fromEntries(Object.entries(OIL_T).map(([k, T]) => [k, { l: T.l, nom: T.nom, ico: T.ico, kc: T.kc.slice(), kcal100: T.per100.kcal, f100: T.per100.f }])) });
function oilInfo(f, g) {
  if (!oilShow(f)) return null;
  return Object.assign(oilTables(), { set: oilDefault(f), ask: oilAskStop(f), fritF: oilFritF(f), kcal: oilCalc(f, g || 100, oilDefault(f)).kcal });
}
// modifier une huile du journal depuis l'iPhone : ses réglages, l'aliment au-dessus (grammes, friture)
function oilEditInfo(k, id) {
  const es = day(k).entries || [], o = es.find(x => x.id === id); if (!o || o.src !== "huile") return null;
  const P = oilPairs(es), pid = Object.keys(P.kids).find(p => P.kids[p].some(x => x.id === id)), p = pid ? es.find(x => x.id === pid) : null;
  const f = p ? oilParentFood(p) : { name: "", per100: {} };
  return Object.assign(oilTables(), { set: o.oil ? oilClean(o.oil) : { t: "huile", l: 2, c: "poele", q: null }, fritF: oilFritF(f), g: p ? p.g : 0, parent: p ? p.name : "", kcal: r0(o.n.kcal) });
}
