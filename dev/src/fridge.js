// ===================== FRIGO (inventaire) =====================
const fridgeDoc = () => Store.get("fridge", {});
const fridgeItems = () => (fridgeDoc().items || []).filter(i => i && i.qty > 0);
function saveFridgeItems(items) { const d = clone(fridgeDoc()) || {}; d.items = items; Store.set("fridge", d); }
const normN = s => (s || "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\(.*?\)/g, "").trim();
const qtyTxt = it => fgQty(it); // quantité lisible (frigo.js) : g, kg, L, pots, livres aux États-Unis
// Un aliment noté sous le nom d'une fiche de la base (« Riz blanc, cuit, sans sel ajouté ») retrouve aussi ce qui est rangé
// sous l'ancien nom de l'app (« Riz blanc (cuit) »), et l'inverse (aliments.js, alSameFood). Rien n'est renommé.
function fridgeFind(name) {
  const it = fridgeFindName(name); if (it) return it;
  const alt = typeof alSameFood === "function" ? alSameFood(name) : [];
  for (const a of alt) { const x = fridgeFindName(a); if (x) return x; }
  return null;
}
function fridgeFindName(name) {
  const n = normN(name); if (!n) return null;
  // plusieurs lignes du même produit : d'abord hors du congélateur, puis la date la plus proche
  const items = fridgeItems().map((i, n) => [i, n]).sort((a, b) => (a[0].zone === "congel") - (b[0].zone === "congel") || (a[0].exp || "9").localeCompare(b[0].exp || "9") || a[1] - b[1]).map(x => x[0]);
  const W = s => s.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !["les", "des", "aux", "avec", "cuit", "cru", "crue", "cuite"].includes(w));
  const nw = W(n);
  return items.find(i => normN(i.name) === n) || items.find(i => { const mw = W(normN(i.name)); if (!mw.length || !nw.length) return false; const [a, b] = mw.length <= nw.length ? [mw, nw] : [nw, mw]; return a.every(w => b.some(x => x === w || x === w + "s" || w === x + "s")); }) || null;
}
// tous les lots de l'aliment trouvé (même nom, dates ou paquets différents), dans l'ordre où on les finit : le congélateur en dernier,
// puis la date la plus proche. Un autre produit au nom proche (« fromage de chèvre » pour « fromage ») n'est jamais un lot du même.
function fridgeLots(name) {
  const it = fridgeFind(name); if (!it) return []; const alt = typeof alSameFood === "function" ? alSameFood(it.name).map(normN) : [], n = normN(it.name);
  const L = fridgeItems().map((i, k) => [i, k]).filter(([i]) => i.id !== it.id && (normN(i.name) === n || alt.includes(normN(i.name))))
    .sort((a, b) => (a[0].zone === "congel") - (b[0].zone === "congel") || (a[0].exp || "9").localeCompare(b[0].exp || "9") || a[1] - b[1]).map(x => x[0]);
  return [it, ...L];
}
// CONTRAT : tout ce qu'il y a chez soi d'un aliment, en grammes : { lots, g, it } (it = 1er lot, avec la quantité totale) ; rien = null
function fridgeStock(name) { const lots = fridgeLots(name); if (!lots.length) return null; const g = lots.reduce((t, i) => t + haveG(i), 0); return { lots, g, it: lots.length > 1 ? Object.assign({}, lots[0], { qty: g, unit: "g" }) : lots[0] }; }
// quand il mange quelque chose qui est dans le frigo, on le retire (journal, recette, préparation, plan, « Copier hier », pont de l'iPhone).
// Placard sans peser (riz, pâtes, huile…) : pas de grammes, « Plein » passe à « Entamé » et la quantité ne bouge pas.
// Déjà marqué « Mangé » depuis le frigo aujourd'hui : on demande avant de retirer une 2e fois (frigo.js, fgDupHit).
function fridgeConsume(name, g) {
  if (g > 0 && fgDupHit(name, g)) return null;
  const lots = fridgeLots(name); if (!lots.length || !(g > 0)) return null;
  const items = clone(fridgeDoc().items || []), logs = []; let left = g, first = null;
  for (const l of lots) { // un paquet après l'autre, jusqu'à la quantité mangée
    const x = items.find(i => i.id === l.id); first = first || x;
    if (fgStaple(x)) { if (x.lvl === "plein") x.lvl = "entame"; break; }
    const was = haveG(x), n = Math.min(left, was);
    x.qty = x.unit === "pc" ? x.qty - n / pcG(x) : x.qty - n;
    if (x.qty <= 0.05) x.qty = 0;
    logs.push({ act: "mange", name: x.name, g: r0(n), from: "journal", jrnl: true, fin: !x.qty }); left -= n; if (left <= 0.05) break;
  }
  saveFridgeItems(items.filter(i => i.qty > 0)); logs.forEach(fgLog);
  return first;
}
// champs facultatifs d'un produit (25/12) : kind « dlc » | « ddm », expAuto (date proposée), opened (jour), lvl (placard), frozen, thaw
// Même ligne seulement si c'est vraiment le même lot : nom, unité, endroit, date et sorte de date, poids d'une pièce, valeurs.
function fgSameLot(i, n) {
  if (normN(i.name) !== normN(n.name) || (i.unit || "g") !== n.unit || (i.zone || "frigo") !== n.zone || i.opened) return false;
  if ((i.exp || null) !== (n.exp || null) || (n.exp && fgKind(i) !== fgKind(n)) || (i.frozen || null) !== (n.frozen || null)) return false;
  if (n.unit === "pc" && (i.gPerPc || null) !== (n.gPerPc || null) && Math.abs(pcG(i) - pcG(n)) > 0.5) return false;
  return !i.per100 || !n.per100 || ["kcal", "p", "c", "f"].every(k => Math.abs((+i.per100[k] || 0) - (+n.per100[k] || 0)) <= 0.5);
}
function fridgeAdd(list, from) {
  const items = clone(fridgeDoc().items || []);
  list.forEach(n0 => {
    const n = Object.assign({}, n0); Object.keys(n).forEach(k => { if (n[k] === undefined) delete n[k]; }); n.zone = n.zone || "frigo"; n.unit = n.unit || "g"; n.cat = n.cat || guessCat(n.name); n.name = String(n.name || "").trim();
    const ex = items.find(i => i.qty > 0 && fgSameLot(i, n));
    if (ex) { ex.qty += n.qty; if (n.lvl) ex.lvl = n.lvl; if (ex.expAuto && !n.expAuto) delete ex.expAuto; if (!ex.per100 && n.per100) ex.per100 = n.per100; if (!ex.gPerPc && n.gPerPc) ex.gPerPc = n.gPerPc; }
    else items.push(Object.assign({ id: uid(), added: Date.now() }, n));
  });
  saveFridgeItems(items);
  list.forEach(n => fgLog({ act: "ajout", name: String(n.name || "").trim(), g: r0(haveG(n)), q: n.qty, u: n.unit || "g", gp: n.gPerPc || null, z: n.zone || "frigo", from: from || "frigo" }));
}
function fridgeText() { return fridgeItems().slice(0, 150).map(i => `${iaTxt(i.name, 60)} (${fgStaple(i) ? { plein: "plein", entame: "entamé", presque: "presque fini" }[fgLvl(i)] : qtyTxt(i)}, ${FRIDGE_ZONES[i.zone || "frigo"]})`).join(", "); }

// ---- péremption (date facultative « exp » sur chaque article, AAAA-MM-JJ) ----
function expDays(it) { if (!it || !it.exp) return null; const d = parseKey(it.exp), t = parseKey(todayKey()); return Math.round((d - t) / 864e5); }
const expSoon = it => fgUrgent(it); // « à finir vite » : 3 jours ou moins, frais seulement (frigo.js)
// texte de la date ; « périmé » seulement pour une date « à consommer jusqu'au », jamais pour « de préférence avant »
const expTxt = it => { const d = expDays(it); return d == null ? "" : d < 0 ? (fgKind(it) === "ddm" ? "souvent bon après" : "périmé") : d === 0 ? "aujourd'hui" : d === 1 ? "demain" : `dans ${d} j`; };
// ---- API frigo pour les autres modules ----
function pantryList() { return fridgeItems().map(i => ({ id: i.id, name: i.name, qty: i.qty, unit: i.unit || "g", gPerPc: i.gPerPc || null, zone: i.zone || "frigo", cat: i.cat || "", exp: i.exp || null, daysLeft: expDays(i), lvl: fgStaple(i) ? fgLvl(i) : null, kind: i.exp ? fgKind(i) : null })); }
function pantryHas(nom) { return !!fridgeFind(nom); }
function pantryUse(nom, qte) { return fridgeConsume(nom, +qte || 0); }
Object.assign(window, { pantryList, pantryHas, pantryUse });

// L'écran du frigo et ses pages : frigovue.js (25/12). Ici restent les données et « décrire ou photographier mes courses ».
function fridgeShopSheet() {
  const F = S.shop || (S.shop = {});
  if (F.items) return `<div class="row between"><h2>Vérifie tes courses</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    ${F.items.map((x, i) => `<div class="entry"><div class="grow">${esc(x.name)}<div class="xs mut">${FRIDGE_ZONES[x.zone] || "Frigo"} · <span>${tSens(FRIDGE_CATS[x.cat] || "", "rayon")}</span></div></div><input type="number" inputmode="decimal" value="${r1(x.qty)}" style="width:70px" data-input="shopQ" data-i="${i}"><span class="xs mut">${x.unit === "pc" ? "pc" : "g"}</span><button class="danger small" data-act="shopDel" data-v="${i}">✕</button></div>`).join("")}
    <div class="row" style="margin-top:10px"><button class="sec grow" data-act="shopReset">Recommencer</button><button class="grow" data-act="shopAdd">Tout ranger</button></div>`;
  return `<div class="row between"><h2>Ranger mes courses</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    <label>Décris ce que tu as acheté (ou dicte-le)</label><textarea id="shopTxt" placeholder="ex. 1 kg de blanc de poulet, 12 œufs, 4 skyr, 1 brocoli, 6 bananes, 1 kg de riz">${esc(F.txt || "")}</textarea>
    <button style="width:100%;margin-top:8px" data-act="shopGo" ${F.busy ? "disabled" : ""}>${F.busy ? '<span class="spin"></span> Analyse…' : "Analyser"}</button>
    <p class="xs mut c">ou</p><label class="btn sec" style="display:block;text-align:center;background:var(--chip);color:var(--txt)">📷 Photo du ticket ou des courses<input type="file" accept="image/*" data-file="shop" style="display:none"></label>
    ${F.err ? `<div class="banner">${esc(F.err)}</div>` : ""}`;
}
async function aiShop(text, blob) {
  return aiJSON(`Tu ranges les courses d'une personne${iaPays() ? ` (pays : ${iaPays()}${iaMagasins() ? ", magasins : " + iaMagasins() : ""})` : ""}. ${text ? "Description : " + iaBloc(text) : "Voici une photo du ticket de caisse ou des courses : lis chaque produit alimentaire."}
Pour chaque aliment donne : name (nom simple en français), qty (nombre), unit ("g" pour un poids, "pc" pour des pièces/pots/unités), gPerPc (poids d'une pièce en g si unit=pc), cat (une parmi : laitier, viande, poisson, oeufs, legume, fruit, fromage, boisson, sauce, feculent, surgele, autre), zone (frigo, congel ou placard selon où ça se range), per100 (valeurs nutritionnelles pour 100 g : kcal, p, c, f, fib, sugar, satfat, salt).
Ignore ce qui n'est pas alimentaire. Réponds UNIQUEMENT en JSON : {"items":[{"name":"","qty":n,"unit":"g","gPerPc":null,"cat":"","zone":"frigo","per100":{"kcal":n,"p":n,"c":n,"f":n,"fib":n,"sugar":n,"satfat":n,"salt":n}}]}`, blob ? [blob] : null);
}

// ===================== SALLE 3D : choix machine → exercice → saisie =====================
function machineSheet(mid) {
  return () => {
    const m = GYM_MACHINES.find(x => x.id === mid); if (!m) return "";
    return `<div class="row between"><h2>${esc(m.label)}</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
      ${m.ex.length ? `<p class="sm mut">Quel exercice fais-tu sur cette machine ?</p>` : `<p class="sm">Zone cardio (tapis, vélos, rameurs). Note ton cardio dans Aujourd'hui → « Sport en plus ».</p>`}
      ${m.ex.map(id => { const x = getEx(id); return `<div class="entry" data-act="gymPickEx" data-v="${esc(id)}"><div style="width:96px;flex:none">${bodyThumbHTML({ prim: x.prim, sec: x.sec, focus: x.focus })}</div><div class="grow"><div class="b">${esc(x.name)}</div><div class="xs mut">${x.focus.map(f => MUSCLES[f][0]).join(", ")}</div></div><button class="sec small" data-act="showMusc" data-v="${esc(id)}" title="Voir comment faire">🎬</button><div class="mut">›</div></div>`; }).join("")}
      ${m.ex.length ? `<p class="xs mut">🎬 = voir le mannequin faire le mouvement, avec les variantes.</p>` : ""}`;
  };
}
function gymExSheet(exId) {
  return () => {
    const w = liveWorkout(); if (!w) return ""; const i = (w.ex || []).findIndex(e => e.id === exId && !e.hidden); if (i < 0) return "";
    return `<div class="row between"><span class="mut sm">${esc(seaVu(w.name))} · ${fmtDur(sxDurMs(w, Date.now()))}</span><button class="sec small" data-act="closeSheet">Fermer</button></div>${exCard(w, w.ex[i], i)}`;
  };
}
