// ===================== CUISINE (lot 1) : avec ce que j'ai, courses, budget, batch =====================
// Données (toutes hors ligne, créées à la volée, aucune migration destructive) :
//  "shoplist" {items:[{id,name,qty,unit,aisle,done,src,…}], log:[{id,t,cost}], last}
//             depuis le 25/12, un article garde ses origines srcs:{"plan"|"rec:<id>"|"low:<nom>":{label,g,pc,note}} (shopSync) ; own = quantité
//             ajoutée à la main ; coché : got (acheté), had (déjà là), tor (à ranger au frigo) puis rg (jour où c'est rangé)
//  "prices"   {items:{<nom normalisé>:{name,price,per:"kg"|"pc"}}, week:<budget hebdo €>}
//  "batch"    {items:[{id,name,portions,left,portionG,per:{kcal,p,c,f},date}]}
const CZ_AISLES = [["fl", "Fruits et légumes"], ["viande", "Viandes et poissons"], ["cremerie", "Crèmerie"], ["epicerie", "Épicerie"], ["surgele", "Surgelés"], ["boisson", "Boissons"], ["autre", "Autre"]];
const CZ_CAT2AISLE = { legume: "fl", fruit: "fl", viande: "viande", poisson: "viande", laitier: "cremerie", fromage: "cremerie", oeufs: "cremerie", feculent: "epicerie", sauce: "epicerie", surgele: "surgele", boisson: "boisson" };
const CZ_BASICS = /^(sel|poivre|eau|sel et poivre|sel, poivre)$/;
const CZ_EPICE = /\b(huiles?|vinaigre|sel|poivre|epices?|curry|paprika|cumin|curcuma|farine|sucre|levure|cacao|chocolat|cafe|the|amandes?|noix|graines?|chia|mais|haricots? rouges?|semoule|boulgour|bouillon|aceite|vinagre)\b/; // rien trouvé par guessCat : l'épicerie avant « Autre »
const czAisle = name => { const a = CZ_CAT2AISLE[guessCat(name || "")] || "autre"; return a === "autre" && CZ_EPICE.test(String(name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ? "epicerie" : a; };
const eur = v => { if (v == null) return "—"; const c = typeof pnCurrency === "function" ? pnCurrency() : "EUR"; return c === "EUR" ? v.toFixed(2).replace(".", ",") + " €" : fgMoney(v); };
const shopDoc = () => Store.get("shoplist", { items: [], log: [] });
const shopAll = () => shopDoc().items || []; // tout, y compris ce qui est déjà à la maison (affiché barré)
const shopItems = () => shopAll().map(s => { const x = shopState(s); return x.struck ? null : Object.assign({}, s, { qty: x.buy, unit: x.unit }); }).filter(Boolean); // ce qu'il faut vraiment acheter (+ cochés)
const priceDoc = () => Store.get("prices", { items: {}, week: null });
const batchItems = () => Store.get("batch", { items: [] }).items || [];
function saveShop(fn) { const d = clone(shopDoc()); d.items = d.items || []; d.log = d.log || []; fn(d); d.log = d.log.filter(l => l.t > Date.now() - 60 * 864e5); Store.set("shoplist", d); }

// ---- correspondance de noms (même logique que le frigo) ----
function czMatch(list, name, get = x => x.name) {
  const n = normN(name); if (!n) return null;
  const W = s => s.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !["les", "des", "aux", "avec", "cuit", "cru", "crue", "cuite"].includes(w));
  const nw = W(n);
  return list.find(i => normN(get(i)) === n) || list.find(i => { const mw = W(normN(get(i))); if (!mw.length || !nw.length) return false; const [a, b] = mw.length <= nw.length ? [mw, nw] : [nw, mw]; return a.every(w => b.some(x => x === w || x === w + "s" || w === x + "s")); }) || null;
}
// poids d'une pièce d'un produit du frigo : le sien, sinon celui de sa fiche, sinon 100 g. La seule règle, partout (frigo, journal, courses).
const pcG = it => it.gPerPc || gPerPcOf(it.name) || 100;
const haveG = it => it.unit === "pc" ? it.qty * pcG(it) : it.qty;
function gPerPcOf(name) { const f = fridgeFind(name); if (f?.gPerPc) return f.gPerPc; const fd = czMatch(allFoods(), name); return fd?.unit || null; }

// ---- objectifs du jour (contrat agent Nutrition : window.dayTargets → {kcal,p,g,l}) ----
function czTargets(k) {
  if (typeof window.dayTargets === "function") { try { const t = window.dayTargets(k); if (t && +t.kcal) return { kcal: +t.kcal, p: +t.p || 0, c: +(t.g ?? t.c) || 0, f: +(t.l ?? t.f) || 0 }; } catch (e) {} }
  const T = targets(); return { kcal: T.kcal, p: T.p, c: T.c, f: T.f };
}
function czRemaining() { const k = todayKey(); const T = czTargets(k); const t = dayTotals(k); return { kcal: Math.max(0, T.kcal - t.kcal), p: Math.max(0, T.p - t.p), c: Math.max(0, T.c - t.c), f: Math.max(0, T.f - t.f) }; }
function czFit(m, R) { // 0..1 : une portion qui comble ce qui reste du jour sans le dépasser
  if (!m || !(m.kcal > 0) || !(R.kcal > 0)) return 0;
  const k = Math.abs(m.kcal - R.kcal) / Math.max(R.kcal, 300), p = R.p > 0 ? Math.max(0, Math.min(R.p, 60) - (m.p || 0)) / Math.max(Math.min(R.p, 60), 20) : 0;
  return Math.max(0, Math.min(1, 1 - 0.5 * Math.min(1, k) - 0.5 * p));
}

// ---- prix et coûts ----
const czCur = () => typeof pnCurrency === "function" ? pnCurrency() : "EUR";
const czCurOk = x => !x.cur || x.cur === czCur(); // un montant noté dans une autre monnaie n'est ni converti ni additionné
function priceOf(name) { const P = priceDoc().items || {}, n = normN(name); return P[n] && czCurOk(P[n]) ? P[n] : czMatch(Object.values(P).filter(czCurOk), name) || null; }
// prix : celui que la personne a noté ; sinon le prix moyen officiel de son pays (prixpays.js) ; inconnu = rien, jamais un prix inventé
function costOf(name, g, pcs) {
  let p = priceOf(name);
  if (!p || !(p.price > 0)) {
    try { p = typeof ppPrice === "function" ? ppPrice(name) : null; } catch (e) { p = null; }
    if (!p || !(p.price > 0) || (p.per === "pc" && !(pcs > 0) && !(g > 0))) return null;
  }
  // passer des pièces aux kilos (ou l'inverse) demande le poids d'une pièce : inconnu = prix inconnu
  if (p.per === "pc") { if (pcs > 0) return p.price * pcs; if (!(g > 0)) return p.price; const gp = gPerPcOf(name); return gp ? p.price * g / gp : null; }
  if (!(g > 0) && pcs > 0) g = pcs * (gPerPcOf(name) || 0);
  return g > 0 ? p.price * g / 1000 : null;
}
function costIngs(ings) { let c = 0, known = 0, n = 0; (ings || []).forEach(i => { if (CZ_BASICS.test(normN(i.name))) return; n++; const v = costOf(i.name, +i.g || 0, i.pc); if (v != null) { c += v; known++; } }); return { cost: known ? c : null, known, n }; }
const costTxt = (C, div = 1) => C.cost == null ? `<span class="mut">prix inconnus</span>` : `≈ ${eur(C.cost / div)}${C.known < C.n ? ` <span class="mut">(${C.known}/${C.n} prix connus)</span>` : ""}`;

// ---- recettes : perso + idées gardées (texte IA analysé) ----
function parseIngLine(l) {
  l = l.replace(/^\s*[-•*·–]+\s*|\s*[*_]+/g, "").replace(/\(.*?\)/g, "").trim(); if (!l || l.length > 90) return null;
  const U = { kg: 1000, g: 1, ml: 1, cl: 10, l: 1000 }; let m;
  if ((m = l.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b\.?\s*(?:de\s+|d['’]\s*)?(.+)$/i))) return { name: m[3].replace(/[,;].*$/, "").trim(), g: parseFloat(m[1].replace(",", ".")) * U[m[2].toLowerCase()] };
  if ((m = l.match(/^(.+?)\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i))) return { name: m[1].trim(), g: parseFloat(m[2].replace(",", ".")) * U[m[3].toLowerCase()] };
  if ((m = l.match(/^(\d+(?:[.,]\d+)?)\s+(.+)$/))) return { name: m[2].replace(/[,;].*$/, "").trim(), pc: parseFloat(m[1].replace(",", ".")) };
  return null;
}
function parseIdeaDishes(note) {
  const out = []; let cur = null, inIng = false;
  String(note.text || "").split("\n").forEach(raw => {
    const l = raw.trim(); const d = l.match(/^[#*\s]*🍽️?\s*(.+?)\s*$/u);
    if (d) { cur = { name: d[1].split("|")[0].replace(/^[*#\s:]+|[*#\s:]+$/g, ""), ings: [], body: [] }; out.push(cur); inIng = false; return; }
    if (!cur || !l) return; cur.body.push(l);
    if (/ingr[ée]dient/i.test(l)) { inIng = true; const after = l.split(/:\s*/).slice(1).join(":"); if (after) after.split(/[,;]/).forEach(x => { const p = parseIngLine(x); if (p) cur.ings.push(p); }); return; }
    if (/mat[ée]riel|[ée]tapes?|pr[ée]paration|cuisson|rep[èe]res|erreurs?|astuce|macros|^\d+\)/i.test(l)) { inIng = false; return; }
    const p = parseIngLine(l); if (p && (inIng || p.g)) cur.ings.push(p);
  });
  return out.filter(x => x.name && x.ings.length).map((x, i) => {
    const B = x.body.join(" "), n = re => { const m = B.match(re); return m ? +m[1] : null; }; // pas écrit = inconnu (null), pas 0
    const per = { kcal: n(/(\d{2,4})\s*kcal/i), p: n(/(?:\bP\b|prot[ée]ines?)\s*[:=]?\s*(\d+)\s*g/i) ?? n(/(\d+)\s*g\s*(?:de\s*)?prot/i), c: n(/(?:\bG\b|glucides)\s*[:=]?\s*(\d+)/i), f: n(/(?:\bL\b|lipides)\s*[:=]?\s*(\d+)/i) };
    return { kind: "idee", id: note.id + ":" + i, name: x.name, ings: x.ings, portions: 1, per, body: x.body };
  });
}
function czRecipes() {
  const perso = recipes().map(r => { const f = recipeAsFood(r); const u = f.unit; return { kind: "perso", id: r.id, name: r.name, ings: (r.ings || []).map(i => Object.assign({ name: i.name, g: +i.g || 0 }, i.allergens ? { allergens: i.allergens } : {})), portions: r.portions || 1, per: { kcal: f.per100.kcal * u / 100, p: f.per100.p * u / 100, c: f.per100.c * u / 100, f: f.per100.f * u / 100 } }; });
  const ideas = (Store.get("notes", { items: [] }).items || []).flatMap(parseIdeaDishes);
  return [...perso, ...ideas];
}
function czAvail(ings) {
  const list = (ings || []).filter(i => !CZ_BASICS.test(normN(i.name)));
  const have = [], miss = [], urgent = []; let la = 0;
  list.forEach(i => { const st = fridgeStock(i.name), m = czManque(i, st); if (st && expSoon(st.lots[0])) urgent.push(st.lots[0]); if (m) miss.push(Object.assign({}, i, m)); else have.push(i); if (st) la++; });
  return { n: list.length, have: have.length, miss, urgent, la }; // have : en quantité suffisante ; la : présents, même en petite quantité
}
// ce qui manque pour la quantité voulue : null = il y en a assez ; {} = rien, quantité inconnue ; { manque, mu } = « 280 g » ou « 2 » pièces.
// Au placard on ne pèse pas : assez, sauf « presque fini ». Unités impossibles à comparer : on dit seulement s'il y en a.
function czManque(i, st) {
  const g = +i.g || 0, pc = +i.pc || 0, u = g > 0 ? "g" : pc > 0 ? "pc" : "", need = g || pc; if (!st) return u ? { manque: need, mu: u } : {};
  const pl = st.lots.filter(fgStaple); if (pl.length && pl.some(x => fgLvl(x) !== "presque")) return null; if (!u) return pl.length ? {} : null;
  const gp = shopGp(i.name); let a = 0; for (const x of st.lots) { if (fgStaple(x)) continue; const xu = x.unit === "pc" ? "pc" : "g", p = x.gPerPc || gp; if (xu === u) a += +x.qty || 0; else if (p) a += u === "g" ? x.qty * p : x.qty / p; else return null; }
  const m = need - a; return m <= need * 0.05 ? null : { manque: u === "g" ? Math.max(5, Math.round(m / 5) * 5) : Math.ceil(m * 2 - 0.05) / 2, mu: u };
}
function recipesAvailHTML() {
  const R = czRemaining();
  const rows = czRecipes().map(r => Object.assign(r, { A: czAvail(r.ings), fit: czFit(r.per, R), C: costIngs(r.ings) }));
  rows.sort((a, b) => (b.A.have / (b.A.n || 1) + 0.1 * b.A.urgent.length) - (a.A.have / (a.A.n || 1) + 0.1 * a.A.urgent.length) || b.fit - a.fit);
  // venu de l'Accueil par « N aliments à finir vite · Recettes › » (bloc 2, 01/12) : les recettes qui les utilisent d'abord
  if (S.czUrgent) rows.sort((a, b) => b.A.urgent.length - a.A.urgent.length);
  if (S.czFirst) rows.sort((a, b) => (b.id === S.czFirst) - (a.id === S.czFirst)); // venu du bouton « Une recette avec ces N » du frigo
  const card = r => `<div class="entry czrec" style="align-items:flex-start">${dishImg(r.name, { ings: r.ings.map(i => i.name) })}<div class="grow">
      <div class="b sm">${esc(platVu(r))} <span class="tag">${r.kind === "perso" ? "ma recette" : "idée gardée"}</span></div>
      <div class="sm czav"><b>${r.A.have}/${r.A.n}</b>${r.A.miss.length ? ` — il manque : ${r.A.miss.map(i => esc(i.name)).join(", ")}` : " — tout est là ✓"}</div>
      ${r.A.urgent.length ? `<div class="xs">⏳ utilise : ${r.A.urgent.map(i => `${esc(i.name)} (${expTxt(i)})`).join(", ")}</div>` : ""}
      <div class="xs mut">${r.per.kcal ? `${r0(r.per.kcal)} kcal · P ${r0(r.per.p)} g / portion` : "macros non précisées"}${r.fit >= 0.7 ? ` · <b style="color:var(--acc)">colle à ce qu'il te reste</b>` : ""} · ${costTxt(r.C, r.portions)}${r.portions > 1 ? "/portion" : ""}</div>
      <div class="row" style="gap:6px;margin-top:4px">${r.kind === "perso" ? `<button class="small" data-act="recPick" data-v="${esc(r.id)}">Manger</button>` : ""}${r.A.miss.length ? `<button class="small sec" data-act="czRecShop" data-v="${esc(r.id)}">🛒 Ajouter les manquants</button>` : ""}</div></div></div>`;
  return `<div class="card"><h2>Avec ce que j'ai</h2><p class="xs mut">Reste du jour : ${r0(R.kcal)} kcal · P ${r0(R.p)} g</p>
    ${rows.length ? rows.map(card).join("") : `<p class="mut sm">Aucune recette pour l'instant. Crée-en une, ou garde des idées ci-dessous.</p>`}</div>`;
}

// ---- liste de courses : chaque article garde ses origines, ce qui est déjà à la maison est barré (25/12) ----
// déjà là = au frigo, au congélateur ou au placard + coché pas encore rangé ; ce qui a été acheté dans la semaine compte même s'il a
// été mangé depuis (sinon refaire la diète ferait racheter le poulet de lundi). Renvoie { q, it, bought }, dans l'unité demandée.
function shopGp(name) { const it = fridgeFind(name); return (it && it.gPerPc) || gPerPcOf(name) || null; } // poids d'une pièce, null = inconnu
// ce que la personne a ajouté elle-même, dans l'unité demandée (ownU : l'unité qu'elle a écrite)
function shopOwn(s, unit) { const q = +s.own || 0, u = s.ownU || s.unit || "pc"; if (!q || u === unit || !unit) return q; const gp = shopGp(s.name) || 100; return unit === "g" ? Math.round(q * gp) : Math.round(q / gp * 10) / 10; }
const shopMix = (name, a, b) => !a || !b || a === b || !!shopGp(name); // deux unités s'additionnent seulement si on connaît le poids d'une pièce
function shopHave(name, unit) {
  const st = fridgeStock(name), it = st ? st.it : null, gp = shopGp(name) || 100, conv = (q, u) => (u === "pc") === (unit === "pc") ? q : unit === "pc" ? q / gp : q * gp;
  const n = normN(name), min = addDays(todayKey(), -6); let pend = 0, cover = 0;
  shopAll().forEach(s => { if (!s.done || normN(s.name) !== n || !(s.tor || (s.rg && s.rg >= min))) return; const q = conv(+(s.got ?? s.qty) || 0, s.unit); if (s.tor) pend += q; cover += q + conv(+s.had || 0, s.unit); });
  const inside = !st ? 0 : unit === "pc" ? st.lots.reduce((t, i) => t + (i.unit === "pc" ? i.qty : i.qty / gp), 0) : st.g; return { q: Math.max(inside + pend, cover), it, bought: cover > 0 };
}
function shopState(s) { // { buy, unit, want, have, struck, why } pour un article ; à la main ou coché : tel quel
  if (!s.srcs || s.done) return { buy: +s.qty || 0, unit: s.unit || "", struck: false };
  const L = Object.values(s.srcs), low = L.some(x => x.low), own0 = +s.own || 0, mine = own0 > 0 || !!s.hand; let g = 0, pc = 0; L.forEach(x => { g += +x.g || 0; pc += +x.pc || 0; });
  const gp = shopGp(s.name) || 100, unit = g > 0 || (own0 && (s.ownU || s.unit) === "g") ? "g" : pc > 0 || own0 ? "pc" : "", own = shopOwn(s, unit);
  const want = unit === "g" ? Math.ceil((g + pc * gp) / 10) * 10 : unit === "pc" ? Math.ceil(pc - 0.05) : 0;
  const pl = fridgeLots(s.name).filter(fgStaple), it = pl.find(i => fgLvl(i) === "plein") || pl.find(i => fgLvl(i) === "entame") || pl[0]; // plusieurs paquets au placard : le plus rempli compte
  if (it && !mine) { const l = fgLvl(it), ok = l !== "presque" && !s.force; return { buy: want, unit, want, have: want, it, struck: ok, lvl: l }; }
  const h = shopHave(s.name, unit === "g" ? "g" : "pc"), have = s.force ? 0 : h.q, miss = want - have;
  const need = unit === "g" ? (miss > 0 ? Math.ceil(miss / 10) * 10 : 0) : unit === "pc" ? Math.max(0, Math.ceil(miss - 0.05)) : 0;
  const struck = !mine && !low && !s.force && (unit ? need <= 0 : !!h.it || h.bought); return { buy: need + own, unit, want: want + own, have, it: h.it, bought: h.bought, struck };
}
// CONTRAT : met la liste en accord avec une source (« plan », « rec:<id> »). ings = quantités TOTALES voulues [{name,g?,pc?,note?}], vide = retirer
// cette source. Les quantités de plusieurs sources s'additionnent ; un article ajouté à la main ou déjà coché n'est jamais retiré.
// Un ingrédient interdit par une allergie n'entre jamais dans la liste par une diète ou une recette (à la main, la personne reste libre).
// Rend ce qui a changé dans les achats : { added:[{name,qty,unit}], removed:[…], changed:[{name,qty,unit,delta}], cost:{before,after} }.
function shopSync(srcKey, label, ings) {
  const need = {};
  (ings || []).forEach(i => { if (!i || !i.name || CZ_BASICS.test(normN(i.name)) || (!/^low:/.test(srcKey) && pnUn(i).al.length)) return; const k = normN(i.name), x = need[k] || (need[k] = { name: i.name, g: 0, pc: 0, notes: [] }); x.g += +i.g || 0; x.pc += +i.pc || 0; if (i.low) x.low = true; if (i.note && !x.notes.includes(i.note)) x.notes.push(i.note); });
  const see = () => { const L = shopItems().filter(s => !s.done), m = new Map(); L.forEach(s => m.set(s.id, { name: s.name, qty: s.qty || 0, unit: s.unit || "", aisle: s.aisle })); return { m, cost: L.reduce((t, s) => t + (shopCost(s) || 0), 0) }; };
  const A = see();
  saveShop(d => {
    // liste d'avant le 25/12 : ce que cette même source avait ajouté est remplacé, pas compté deux fois
    d.items = d.items.filter(s => s.done || s.srcs || !s.src || s.src === "main" || !(s.src === label || (srcKey === "plan" && s.src === "plan")));
    d.items.forEach(s => { if (!s.done && s.srcs) delete s.srcs[srcKey]; });
    Object.entries(need).forEach(([k, x]) => {
      const o = { label: label || "", g: Math.round(x.g * 10) / 10, pc: x.pc }; if (x.low) o.low = true; if (x.notes.length) o.note = x.notes.join(", ");
      const u = x.g > 0 ? "g" : x.pc > 0 ? "pc" : "", L = d.items.filter(i => !i.done && normN(i.name) === k); // « 2 pièces » à la main et 300 g sans poids connu : deux lignes
      let s = L.find(i => i.srcs) || L.find(i => !(+i.qty > 0) || shopMix(i.name, i.unit, u));
      if (!s) { s = { id: uid(), name: x.name, qty: 0, unit: "", aisle: czAisle(x.name), done: false, src: srcKey === "plan" ? "plan" : label || "", srcs: {} }; d.items.push(s); }
      else if (!s.srcs) { s.own = +s.qty || 0; s.ownU = s.unit || ""; s.srcs = {}; if (!s.own) s.own = null; if (s.own == null) s.hand = true; }
      s.srcs[srcKey] = o;
    });
    d.items = d.items.filter(s => s.done || !s.srcs || Object.keys(s.srcs).length || s.own || s.hand);
    d.items.forEach(s => { if (!s.done && s.srcs && !Object.keys(s.srcs).length) { s.qty = s.own || 0; s.unit = s.own ? s.ownU || s.unit : ""; ["srcs", "own", "ownU", "hand"].forEach(k => delete s[k]); } });
    // quantité totale écrite aussi dans « qty » : une ancienne version de l'app lit toujours une liste juste
    d.items.forEach(s => { if (s.done || !s.srcs) return; const L = Object.values(s.srcs), g = L.reduce((t, x) => t + (x.g || 0), 0), pc = L.reduce((t, x) => t + (x.pc || 0), 0); const u = g > 0 || (s.own && (s.ownU || s.unit) === "g") ? "g" : pc > 0 || s.own ? "pc" : "", n = u === "g" ? g + pc * (shopGp(s.name) || 100) : pc, own = shopOwn(s, u); if (s.own && !s.ownU) s.ownU = s.unit; s.unit = u; s.qty = Math.ceil(n + own); });
  });
  const B = see(), out = { added: [], removed: [], changed: [], cost: { before: A.cost, after: B.cost } };
  B.m.forEach((x, id) => { const o = A.m.get(id); if (!o) out.added.push(x); else if (o.qty !== x.qty || o.unit !== x.unit) out.changed.push(Object.assign({ delta: o.unit === x.unit ? x.qty - o.qty : x.qty }, x)); });
  A.m.forEach((x, id) => { if (!B.m.has(id)) out.removed.push(x); });
  if (!/^low:/.test(srcKey) && (out.added.length || out.removed.length || out.changed.length)) saveShop(d => { d.last = Object.assign({ t: Date.now(), key: srcKey, label: label || "", first: !A.m.size, np: [...out.added, ...out.removed, ...out.changed].filter(x => shopCost(x) == null).length }, out); });
  return out;
}
// ings : [{name, g?, pc?}] (quantités totales voulues) → s'appuie sur shopSync ; renvoie le nombre d'articles à acheter pour cette source
function shopAddMissing(ings, src) {
  const r = src && src !== "plan" ? czRecipes().find(x => x.name === src) : null, key = src === "plan" ? "plan" : "rec:" + (r ? r.id : normN(src || "liste"));
  shopSync(key, src === "plan" ? "ta diète" : src || "", ings); return shopItems().filter(s => !s.done && s.srcs && s.srcs[key]).length;
}
const shopQtyTxt = s => !s.qty ? "" : s.unit === "pc" ? `${fgNum(s.qty)}` : fgAmt(s.name, s.qty, "g");
const shopCost = s => costOf(s.name, s.unit === "g" ? s.qty : 0, s.unit === "pc" ? s.qty : 0);
function shopText() {
  const its = shopItems().filter(s => !s.done);
  return "Liste de courses\n" + CZ_AISLES.map(([k, l]) => { const L = its.filter(s => (s.aisle || "autre") === k); return L.length ? `\n${l}\n${L.map(s => `- ${s.name}${s.qty ? " (" + shopQtyTxt(s) + ")" : ""}`).join("\n")}` : ""; }).join("") + "\n";
}
const CZ_AISLE_IC = { fl: "🥦", viande: "🥩", cremerie: "🥛", epicerie: "🗄️", surgele: "❄️", boisson: "🧃", autre: "🧺" };
// pourquoi l'article est là (« diète : lundi, jeudi · recette : saumon-riz ») ou pourquoi il est barré
function shopWhy(s, x) {
  if (x.struck) {
    if (x.lvl) return x.lvl === "plein" ? "déjà au placard · plein" : "déjà au placard · entamé";
    if (!x.it) return "déjà acheté cette semaine"; if (!x.unit) return "déjà chez toi";
    const h = fgAmt(s.name, x.unit === "pc" ? Math.round(x.have * 10) / 10 : x.have, x.unit), w = x.unit === "pc" ? fgNum(x.want) : fgAmt(s.name, x.want, "g"), z = x.it.zone;
    return z === "congel" ? `déjà au congélo (${h}, il en faut ${w})` : z === "placard" ? `déjà au placard (${h}, il en faut ${w})` : `déjà dans ton frigo (${h}, il en faut ${w})`;
  }
  const L = Object.entries(s.srcs || {}).sort((a, b) => (b[0] === "plan") - (a[0] === "plan")).map(([k, v]) => k === "plan" ? (v.note ? `diète : ${v.note}` : "diète") : v.low ? v.label : `recette : ${platVu({ name: v.label, rid: recipes().some(r => "rec:" + r.id === k) ? k.slice(4) : "" })}`);
  if ((s.own || s.hand) && L.length) L.unshift("ajouté par toi");
  if (x.have > 0 && x.it && x.want > x.buy) L.push(`tu en as déjà ${fgAmt(s.name, Math.round(x.have * 10) / 10, x.unit)}`);
  return L.join(" · ");
}
function shopLastHTML(d) { // bandeau vert : ce que la diète ou une recette vient de changer
  const l = d.last; if (!l || l.first || S.czEd) return ""; const q = x => x.qty ? ` ${shopQtyTxt(x)}` : "", D = l.cost ? l.cost.after - l.cost.before : 0;
  const P = [...(l.removed || []).map(x => `− ${esc(x.name)}`), ...(l.added || []).map(x => `+ ${esc(x.name)}${q(x)}`), ...(l.changed || []).filter(x => x.delta).map(x => `${x.delta > 0 ? "+" : "−"} ${esc(x.name)}${q(Object.assign({}, x, { qty: Math.abs(x.delta) }))}`)];
  if (!P.length) return "";
  return `<div class="fgok" role="status"><div class="grow"><b>✓ ${l.key === "plan" ? "Liste mise à jour avec ta diète" : "Liste mise à jour"}</b><span>${P.slice(0, 4).join(", ")}${P.length > 4 ? "…" : ""}${Math.abs(D) >= 0.5 ? ` · ${D > 0 ? "+" : "−"}${eur(Math.abs(D))}` : ""}${l.np ? ` · ${l.np} sans prix` : ""}</span></div><button class="fgx" data-act="czLastOk" aria-label="Fermer le message">✕</button></div>`;
}
function shopHeadTxt(all, tot) { // « Pour ta diète et 2 recettes · ≈ 38 € · sans tes allergènes » (seulement si tout est vérifié)
  const K = new Map(); all.filter(s => !s.done).forEach(s => Object.entries(s.srcs || {}).forEach(([k, v]) => K.set(k, v.label)));
  const plan = K.get("plan"), n = [...K.keys()].filter(k => /^rec:/.test(k)).length, die = plan ? (/^(ta|ton) /.test(plan) ? plan : `ta diète « ${plan} »`) : "", rec = n > 1 ? `${n} recettes` : "1 recette";
  const t = [plan && n ? `Pour ${die} et ${rec}` : plan ? `Pour ${die}` : n ? `Pour ${rec}` : "", tot.k ? `≈ ${eur(tot.c)}` : ""];
  const L = all.filter(s => !s.done || s.tor), J = pnPrefs().al.size && L.length ? pnJuge(L.map(s => ({ name: s.name }))) : null; if (J && !J.al.length) t.push(J.doute.length ? pnDoute(J) : "sans tes allergènes");
  return t.filter(Boolean).join(" · ");
}
function shopListHTML() {
  const d = shopDoc(), all = shopAll(), ed = !!S.czEd, its = shopItems(), todo = its.filter(s => !s.done), wait = all.filter(s => s.done && s.tor), old = all.filter(s => s.done && !s.tor);
  const tot = todo.reduce((t, s) => { const c = shopCost(s); if (c != null) { t.c += c; t.k++; } return t; }, { c: 0, k: 0 }), B = +priceDoc().week || 0;
  const delta = new Map(((d.last && !d.last.first && d.last.changed) || []).filter(x => x.delta).map(x => [normN(x.name), x])), gone = (d.last && !d.last.first && d.last.removed || []).filter(x => !all.some(s => normN(s.name) === normN(x.name)));
  const row = s => {
    const x = shopState(s), b = Object.assign({}, s, { qty: x.buy, unit: x.unit }), c = x.struck ? null : shopCost(b), why = shopWhy(s, x), dl = delta.get(normN(s.name)), al = !s.done ? pnUn({ name: s.name }) : null;
    const q = shopQtyTxt(x.struck ? Object.assign({}, b, { qty: x.lvl ? 0 : x.want }) : b), name = `${esc(capFr(s.name))}${q ? ` · ${q}` : ""}`;
    const box = x.struck ? `<button class="fgtile" data-act="czShopForce" data-v="${esc(s.id)}" aria-label="${esc(`${s.name} : ${why}. Toucher pour l'acheter quand même`)}">${fgIcon(s.name)}</button>` : `<input type="checkbox" class="fgcheck" data-ic="${fgIcon(s.name)}" data-act="czShopChk" data-v="${esc(s.id)}" ${s.done ? "checked" : ""} aria-label="${esc(s.name)}">`;
    return `<label class="fgline czshop${x.struck ? " struck" : s.done ? " done" : ""}">${box}<span class="grow"><b>${name}</b>${why ? `<span class="fgsub">${esc(why)}</span>` : ""}${al && al.al.length ? `<span class="fgsub fgwarn">${esc(pnContient(al.al))}</span>` : ""}</span><span class="fgends">${dl && !s.done && dl.delta > 0 ? `<span class="fgpill grn">+${shopQtyTxt(Object.assign({}, dl, { qty: dl.delta }))}</span>` : ""}${ed ? `<button class="fgx" data-act="czShopDel" data-v="${esc(s.id)}" aria-label="${esc(`Retirer ${s.name} de la liste`)}">✕</button>` : c != null ? `<span class="fgpill gry">≈ ${eur(c)}</span>` : ""}</span></label>`; };
  const wn = new Set(wait.map(s => normN(s.name))), shown = all.filter(s => s.tor && s.done || !s.done && !(wn.has(normN(s.name)) && shopState(s).struck)); // déjà coché juste à côté : pas de 2e ligne barrée
  const groups = CZ_AISLES.map(([k, l]) => { const L = shown.filter(s => (s.aisle || "autre") === k), G = gone.filter(x => (x.aisle || "autre") === k); if (!L.length && !G.length) return "";
    const c = L.filter(s => !s.done && !shopState(s).struck).reduce((t, s) => { const st = shopState(s); return t + (shopCost(Object.assign({}, s, { qty: st.buy, unit: st.unit })) || 0); }, 0);
    return `<div class="fgc"><div class="fgh"><h3>${CZ_AISLE_IC[k]} ${l}</h3>${c ? `<span class="fgcount">≈ ${eur(c)}</span>` : ""}</div>${L.map(row).join("")}${G.map(x => `<div class="fgline struck"><span class="fgtile" aria-hidden="true">${fgIcon(x.name)}</span><span class="grow"><b>${esc(capFr(x.name))}</b><span class="fgsub">${d.last.key === "plan" ? "retiré : plus dans ta diète" : "retiré : plus dans tes recettes"}</span></span></div>`).join("")}</div>`; }).join("");
  const head = shopHeadTxt(all, tot);
  return `<div class="fgv"><div class="fgtop"><h1>Courses de la semaine</h1></div>${head ? `<p class="fglead">${esc(head)}</p>` : ""}
    ${shopLastHTML(d)}${fgStoreRow()}
    ${groups || `<div class="fgc fgmid"><div class="fgbig" aria-hidden="true">🛒</div><h3>Ta liste est vide</h3><p class="fglead">Ajoute un article, ou pars de ton plan de repas : ce que tu as déjà chez toi sera barré.</p></div>`}
    <div class="fgc"><div class="row" style="gap:8px"><input id="czShopN" placeholder="Ajouter (ex. 6 œufs, 500 g de riz)" aria-label="Ajouter un article à la liste"><button class="fgplus" data-act="czShopAdd" aria-label="Ajouter à la liste">＋</button></div>
      ${ed ? `<select id="czShopA" aria-label="Rayon" style="margin-top:8px">${CZ_AISLES.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}<option value="" selected>Rayon auto</option></select>` : ""}
      <div class="fgbtns">${mealPlan() ? `<button class="sec" data-act="czPlanShop">Depuis mon plan de repas</button>` : ""}${todo.length ? `<button class="sec" data-act="czShare">Partager la liste</button>` : ""}${all.length ? `<button class="sec" data-act="czEdit" aria-pressed="${ed}">${ed ? "Terminé" : "Modifier"}</button>` : ""}</div>
      ${S.czShare ? `<textarea id="czShareTxt" readonly style="margin-top:8px;height:140px" aria-label="Texte de la liste">${esc(shopText())}</textarea>` : ""}</div>
    ${tot.k ? `<p class="fgtot">${B ? `Total ≈ ${eur(tot.c)} · budget ${eur(B)}` : `Total ≈ ${eur(tot.c)}`}</p>` : ""}
    ${tot.k < todo.length ? `<p class="fglead">${todo.length - tot.k > 1 ? `${todo.length - tot.k} articles sans prix, pas comptés : ajoute-les` : "1 article sans prix, pas compté : ajoute-le"} dans « Budget et prix ».</p>` : ""}
    ${old.length ? `<details class="fgfold"><summary>✓ Déjà achetés · ${old.length}</summary>${old.map(s => `<div class="fgline done"><span class="fgtile" aria-hidden="true">${fgIcon(s.name)}</span><span class="grow"><b><span class="fgn">${esc(s.name)}</span>${s.qty ? ` · ${shopQtyTxt(s)}` : ""}</b></span><button class="fglink" data-act="czShopBack" data-v="${esc(s.id)}" aria-label="${esc(s.rg ? `Racheter ${s.name}` : `Remettre ${s.name} sur la liste`)}">${s.rg ? "Racheter" : "Remettre"}</button></div>`).join("")}<button class="sec" data-act="czShopClear">Retirer les cochés</button></details>` : ""}</div>`;
}

// ---- budget ----
const weekLog = () => { const w0 = parseKey(weekKey()).getTime(); return (shopDoc().log || []).filter(l => l.t >= w0); };
function weekSpent() { return weekLog().filter(czCurOk).reduce((t, l) => t + (+l.cost || 0), 0); }
function weekUnknown(todo) { // ce que le budget ne compte pas : dit clairement, jamais « 0 € » en silence
  const L = weekLog(), a = L.filter(l => l.np).length, o = L.filter(l => !czCurOk(l)).length, n = todo.filter(s => shopCost(s) == null).length;
  return [a ? (a > 1 ? `${a} achats sans prix` : "1 achat sans prix") : "", o ? (o > 1 ? `${o} achats dans une autre monnaie` : "1 achat dans une autre monnaie") : "", n ? (n > 1 ? `${n} articles sans prix` : "1 article sans prix") : ""].filter(Boolean).join(" · ");
}
function budgetHTML() {
  const P = priceDoc(); const known = Object.entries(P.items || {});
  const todo = shopItems().filter(s => !s.done); const planned = todo.reduce((t, s) => t + (shopCost(s) || 0), 0); const spent = weekSpent(); const B = +P.week || 0;
  const names = new Map(); [...todo.map(s => s.name), ...recipes().flatMap(r => (r.ings || []).map(i => i.name)), ...(mealPlan()?.days || []).flatMap(d => d.meals.flatMap(m => (m.ingredients || []).map(i => i.name)))]
    .forEach(n => { if (n && !CZ_BASICS.test(normN(n)) && !priceOf(n) && !names.has(normN(n))) names.set(normN(n), n); });
  const row = (key, name, p) => `<div class="entry czprice" data-prow="${esc(key)}" data-n="${esc(name)}" style="align-items:center"><span class="grow sm">${esc(name)}</span><input type="number" inputmode="decimal" step="0.01" min="0" value="${p ? esc(p.price) : ""}" placeholder="€" style="width:76px" data-cz="price"><select data-cz="price" style="width:auto">${[["kg", "€/kg"], ["pc", "€/unité"]].map(([v, l]) => `<option value="${v}" ${(p?.per || "kg") === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
  const pct = x => B ? Math.min(100, x / B * 100) : 0;
  return `<div class="card"><h2>💶 Budget de la semaine</h2>
    <div class="row" style="gap:8px;align-items:center"><label class="sm" style="margin:0">Budget hebdo (€)</label><input id="czBudget" type="number" inputmode="decimal" min="0" step="1" value="${B || ""}" placeholder="ex. 60" style="width:90px" data-cz="budget"></div>
    ${B ? `<div class="bar czgauge" style="margin-top:10px;display:flex"><i style="width:${pct(spent)}%;background:var(--acc)"></i><i style="width:${Math.max(0, Math.min(100 - pct(spent), pct(planned)))}%;background:var(--acc);opacity:.35;border-radius:0"></i></div>
      <p class="sm">${eur(spent)} achetés + ${eur(planned)} sur la liste · budget ${eur(B)} · ${spent + planned <= B ? `reste ${eur(B - spent - planned)}` : `${eur(spent + planned - B)} au-dessus`}</p>${weekUnknown(todo) ? `<p class="xs mut">Pas compté : ${weekUnknown(todo)}.</p>` : ""}` : `<p class="xs mut">Fixe un budget pour suivre tes achats de la semaine (articles cochés dans la liste).</p>`}</div>
    <div class="card"><h2>Mes prix moyens</h2><p class="xs mut">Saisis le prix que tu paies d'habitude ; il est retenu pour estimer le coût des recettes, du plan et de la liste.</p>
      ${known.map(([k, p]) => row(k, p.name, p) + (czCurOk(p) ? "" : `<p class="xs mut">Noté en ${esc(p.cur)} : pas utilisé dans ta monnaie.</p>`)).join("") || `<p class="mut sm">Aucun prix enregistré.</p>`}
      ${names.size ? `<h3>Sans prix</h3>${[...names].slice(0, 15).map(([k, n]) => row(k, n, null)).join("")}` : ""}
      <input id="czPriceN" placeholder="Autre aliment" style="margin-top:8px"><div class="row" style="margin-top:6px;gap:6px"><input id="czPriceV" class="grow" type="number" inputmode="decimal" step="0.01" placeholder="€" style="width:70px"><select id="czPriceU" class="grow"><option value="kg">€/kg</option><option value="pc">€/unité</option></select><button class="small" data-act="czPriceAdd">+</button></div></div>`;
}
function setPrice(key, name, price, per) { const d = clone(priceDoc()); d.items = d.items || {}; if (price > 0) d.items[key] = { name, price, per, cur: czCur() }; else delete d.items[key]; Store.set("prices", d); }

// ---- batch cooking ----
function batchHTML() {
  const B = S.czB || {}; const its = batchItems();
  const live = its.filter(b => b.left > 0), done = its.filter(b => !(b.left > 0));
  const row = b => `<div class="entry czbatch" style="align-items:center"><div class="grow"><div class="b sm">${esc(platVu(b))}</div><div class="xs mut">${fgNum(b.left, 2)}/${esc(b.portions)} portion(s) · ${nq(b.per.kcal)} kcal · P ${nq(b.per.p)} · G ${nq(b.per.c)} · L ${nq(b.per.f)} · préparé ${b.date ? fmtDay(b.date) : ""}</div></div>${b.left > 0 ? `<button class="small" data-act="czBatchEat" data-v="${esc(b.id)}">Mangé</button>` : `<button class="ghost small" data-act="czBatchDel" data-v="${esc(b.id)}">✕</button>`}</div>`;
  const f = (id, l, v, t = "number") => `<div class="grow"><label>${l}</label><input id="${id}" type="${t}" ${t === "number" ? 'inputmode="decimal"' : ""} value="${esc(v ?? "")}"></div>`;
  return `<div class="card"><h2>🍱 Mes préparations</h2>${live.length ? live.map(row).join("") : `<p class="mut sm">Aucune préparation en cours.</p>`}${done.length ? `<details><summary class="xs mut">Terminées (${done.length})</summary>${done.map(row).join("")}</details>` : ""}</div>
    ${czFold("batchNew", "+ Nouvelle préparation", () => batchFormHTML(B, f))}`;
}
function batchFormHTML(B, f) {
  return `<div class="card"><h2>Nouvelle préparation</h2>
      ${recipes().length ? `<label>Partir d'une recette (facultatif)</label><select data-cz="bRec"><option value="">—</option>${recipes().map(r => `<option value="${esc(r.id)}" ${B.rec === r.id ? "selected" : ""}>${esc(motVu(r.name))}</option>`).join("")}</select>${B.rec ? `<p class="xs mut" style="margin:4px 0 0">Ses ingrédients seront retirés du frigo.</p>` : ""}` : ""}
      ${f("czBN", "Nom", B.name, "text")}
      <div class="row">${f("czBP", "Portions", B.portions || 4)}${f("czBG", "Poids d'une portion (g)", B.portionG || "")}</div>
      <div class="row">${f("czBk", "kcal / portion", B.kcal)}${f("czBp", "P (g)", B.p)}${f("czBc", "G (g)", B.c)}${f("czBf", "L (g)", B.f)}</div>
      ${f("czBD", "Préparé le", B.date || todayKey(), "date")}
      <button style="width:100%;margin-top:10px" data-act="czBatchSave">Enregistrer la préparation</button></div>`;
}

// ---- ingrédients d'un plan ----
function planIngs(P) { return (P?.days || []).flatMap(d => d.meals.flatMap(m => (m.ingredients || []).map(i => ({ name: i.name, g: +i.g || 0 })))); }

// ---- navigation Cuisine : Frigo · Ma semaine · Courses (25/12 ; avant : 4 onglets) ----
// Les recettes sont dans Explorer (page « Recettes », fiche.js) et s'ouvrent aussi depuis le frigo ; Ma semaine : semaine.js.
// Remplace la vue de nutrition.js sans modifier ce fichier (cuisine2.js est chargé après).
const CZ_TABS = [["plan", "📅", "Ma semaine"], ["frigo", "🧊", "Frigo"], ["courses", "🛒", "Courses"]]; // ordre demandé par Vuthy le 31/12 ; la page ouverte par défaut reste le Frigo (czTab)
const CZ_OLD = { batch: "plan", budget: "courses" }; // anciens onglets → nouveaux (« recettes » et « idees » : page Recettes, czGoTab dans fiche.js)
const czTab = () => { const k = CZ_OLD[S.kTab] || S.kTab; return k === "recettes" || CZ_TABS.some(t => t[0] === k) ? k : "frigo"; }; // « recettes » : page à part, ouverte par czRedirige (fiche.js)
const czFold = (key, label, html) => { const on = (S.czFold || {})[key];
  return `<button class="sec czfold" style="width:100%;margin:2px 0 10px;justify-content:space-between" data-act="czFold" data-v="${esc(key)}"><span>${label}</span><span>${on ? "▴" : "▾"}</span></button>${on ? html() : ""}`; };
function budgetLine() { const B = +priceDoc().week || 0; if (!B) return "💶 Budget et prix"; return `💶 Budget : ${eur(weekSpent())} / ${eur(B)}`; }
function viewKitchen() {
  const k = czTab(); const n = shopItems().filter(x => !x.done).length;
  const tabs = `<div class="ktabs cztabs" role="tablist">${CZ_TABS.map(([v, ic, l]) => `<button role="tab" aria-selected="${k === v}" class="ktab ${k === v ? "on" : ""}" data-act="kTab" data-v="${v}"><span aria-hidden="true">${ic}</span>${l}${v === "courses" && n ? ` <b class="czbadge">${n}</b>` : ""}</button>`).join("")}</div>`;
  let body;
  if (k === "frigo") body = viewFridge();
  else if (k === "plan") body = smWeekHTML();
  else body = (shopDoc().last ? "" : smFlashHTML()) + shopListHTML() + czFold("budget", budgetLine(), budgetHTML);
  return statusBanner() + tabs + body;
}

// ---- saisie (prix, budget, recette de départ du batch) ----
document.addEventListener("change", ev => {
  const el = ev.target; const k = el.dataset?.cz; if (!k) return;
  if (k === "price") { const row = el.closest("[data-prow]"); const v = parseFloat(String(row.querySelector("input").value).replace(",", ".")); setPrice(row.dataset.prow, row.dataset.n, v, row.querySelector("select").value); }
  else if (k === "budget") { const d = clone(priceDoc()); d.items = d.items || {}; d.week = parseFloat(el.value) || null; Store.set("prices", d); }
  else if (k === "bRec") { const r = recipes().find(x => x.id === el.value); if (!r) { S.czB = {}; render(); return; } const f = recipeAsFood(r); const u = f.unit;
    S.czB = { rec: r.id, name: r.name, portions: r.portions || 1, portionG: u, kcal: r0(f.per100.kcal * u / 100), p: r0(f.per100.p * u / 100), c: r0(f.per100.c * u / 100), f: r0(f.per100.f * u / 100), date: todayKey() }; render(); }
});

const CZ_ACT = {
  czFold: el => { S.czFold = S.czFold || {}; S.czFold[el.dataset.v] = !S.czFold[el.dataset.v]; render(); },
  // « Copier hier » (bouton du journal) : remplace la version d'actions.js pour retirer aussi du frigo ce qui y est
  copyYesterday: () => { const es = suCopyable(day(addDays(S.day, -1)).entries); /* sans les compléments cochés (complements.js) */ if (!es.length) { toast("Rien de noté la veille"); return; }
    updDay(d => es.forEach(e => d.entries.push(Object.assign(clone(e), { id: uid(), t: Date.now() })))); const out = entriesConsume(es);
    toast(`${es.length} aliment(s) copiés d'hier` + (out ? ` · ${out} retiré(s) du frigo` : "")); render(); },
  czRecShop: el => { const r = czRecipes().find(x => x.id === el.dataset.v); if (!r) return; const n = shopAddMissing(r.ings, r.name); toast(n ? `${n} article(s) ajouté(s) à la liste` : "Tout est déjà chez toi"); },
  czPlanShop: () => { const P = mealPlan(); let ings = (P?.days || []).flatMap(d => planIngs({ days: [d] }).map(i => Object.assign(i, { note: String(d.day || "").toLowerCase() })));
    if (!ings.length) ings = (P?.shopping || []).flatMap(s => (s.items || []).map(i => parseIngLine(`${i.qty || ""} ${i.name}`) || { name: i.name }));
    const n = shopAddMissing(ings, "plan"); toast(n ? `${n} article(s) manquant(s) ajouté(s)` : "Rien ne manque"); },
  czShopAdd: () => { const t = ($("#czShopN")?.value || "").trim(); if (!t) return; const p = parseIngLine(t) || { name: t }; const a = $("#czShopA")?.value; $("#czShopN").value = "";
    saveShop(d => { const q = r0(p.g) || p.pc || 0, u = p.g ? "g" : p.pc ? "pc" : "", ex = d.items.find(s => !s.done && s.srcs && normN(s.name) === normN(p.name) && shopMix(s.name, s.unit, u) && shopMix(s.name, +s.own ? s.ownU || s.unit : "", u));
      if (ex) { if (q) { ex.own = +ex.own ? shopOwn(ex, u) + q : q; ex.ownU = u; } ex.hand = true; ex.force = !ex.own; return; } d.items.push({ id: uid(), name: p.name, qty: p.g ? r0(p.g) : p.pc || 0, unit: p.g ? "g" : p.pc ? "pc" : "", aisle: a || czAisle(p.name), done: false, src: "main" }); }); render(); },
  // cocher au magasin : le prix est compté une seule fois, et le produit attend dans « Ranger mes courses » (plus rangé un par un).
  // Frigo pas activé : on coche, c'est tout.
  czShopChk: el => { el.blur(); // sinon la case garde le focus et l'écran (total, budget) ne se met à jour qu'au tap suivant
    const s = shopItems().find(x => x.id === el.dataset.v); if (!s) return; const on = el.checked, st = shopState(shopAll().find(x => x.id === s.id)), c = shopCost(s);
    saveShop(d => { const x = d.items.find(i => i.id === s.id); x.done = on; d.log = d.log.filter(l => l.id !== s.id);
      if (on) { x.tot = [x.qty, x.unit]; x.qty = s.qty; x.unit = s.unit; x.got = s.qty; x.had = Math.max(0, (st.have || 0)); if (fgOn()) x.tor = true; d.log.push(c != null ? { id: s.id, t: Date.now(), cost: c, cur: czCur() } : { id: s.id, t: Date.now(), np: true }); }
      else { if (x.tot) { x.qty = x.tot[0]; x.unit = x.tot[1]; } ["tor", "rg", "got", "had", "tot"].forEach(k => delete x[k]); } });
    toast(on ? (fgOn() ? `${s.name} : à ranger au retour` : `${s.name} : acheté`) : `${s.name} remis sur la liste`); },
  // pas encore rangé = une correction (l'achat n'est plus compté) ; déjà rangé au frigo = un nouvel achat, le premier garde son rangement
  czShopBack: el => { saveShop(d => { const x = d.items.find(i => i.id === el.dataset.v); if (!x) return;
    if (x.rg) { d.items.push({ id: uid(), name: x.name, qty: +(x.got ?? x.qty) || 0, unit: x.unit || "", aisle: x.aisle || czAisle(x.name), done: false, src: "main" }); return; }
    d.log = d.log.filter(l => l.id !== x.id); x.done = false; x.src = "main"; delete x.srcs; delete x.own; delete x.ownU; delete x.hand; ["tor", "rg", "got", "had", "tot"].forEach(k => delete x[k]); }); },
  czShopForce: el => saveShop(d => { const x = d.items.find(i => i.id === el.dataset.v); if (x) x.force = true; }),
  czShopDel: el => saveShop(d => { d.items = d.items.filter(i => i.id !== el.dataset.v); }),
  czShopClear: () => saveShop(d => { d.items = d.items.filter(i => !i.done || i.tor); }), // jamais ce qui attend d'être rangé
  czEdit: () => { S.czEd = !S.czEd; render(); },
  czLastOk: () => saveShop(d => { delete d.last; }),
  czShare: async () => { const txt = shopText(); S.czShare = true; render();
    try { if (navigator.share) { await navigator.share({ title: "Liste de courses", text: txt }); return; } await navigator.clipboard.writeText(txt); toast("Liste copiée"); } catch (e) {} },
  czPriceAdd: () => { const n = ($("#czPriceN")?.value || "").trim(); const v = parseFloat(($("#czPriceV")?.value || "").replace(",", ".")); if (!n || !(v > 0)) return; setPrice(normN(n), n, v, $("#czPriceU").value); },
  czBatchSave: () => { const v = id => $("#" + id)?.value || ""; const num = id => parseFloat(v(id).replace(",", ".")) || 0; const name = v("czBN").trim(); const portions = Math.max(1, Math.round(num("czBP")));
    if (!name) { toast("Donne un nom à la préparation"); return; }
    const d = clone(Store.get("batch", { items: [] })); d.items = d.items || [];
    // les ingrédients sont retirés du frigo à la préparation (recette de départ × portions préparées / portions de la recette)
    const r = recipes().find(x => x.id === S.czB?.rec); let out = 0;
    if (r) { const k = portions / (r.portions || 1); (r.ings || []).forEach(i => { if (fridgeConsume(i.name, (+i.g || 0) * k)) out++; }); }
    d.items.unshift({ id: uid(), name, portions, left: portions, portionG: num("czBG") || null, per: { kcal: num("czBk"), p: num("czBp"), c: num("czBc"), f: num("czBf") }, date: v("czBD") || todayKey(), recipeId: r?.id || null, used: !!r });
    S.czB = {}; S.czFold = Object.assign(S.czFold || {}, { batchNew: false }); Store.set("batch", d); toast("Préparation enregistrée" + (out ? ` · ${out} ingrédient(s) retiré(s) du frigo` : "")); },
  // « Mangé » : note 1 portion au jour affiché dans le journal (S.day) ; ne retire rien du frigo (déjà fait à la préparation)
  // Une portion, ou ce qui reste s'il y en a moins (fgLeftTake, frigo.js : la même règle que l'écran du frigo).
  czBatchEat: el => { const k = S.day || todayKey(), T = fgLeftTake(el.dataset.v, 1, "mange", "", k); if (!T) return;
    toast(`${platVu(T.b)} : ${fgNum(T.n, 2)} portion notée ${k === todayKey() ? "aujourd'hui" : "le " + fmtDay(k)} (reste ${fgNum(T.b.left, 2)})`); },
  czBatchDel: el => { const d = clone(Store.get("batch", { items: [] })); d.items = (d.items || []).filter(x => x.id !== el.dataset.v); Store.set("batch", d); },
};
Object.assign(RECIPE_ACT, CZ_ACT);
