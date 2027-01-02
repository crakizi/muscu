// ===================== LE FRIGO (25/12) : règles et données, sans écran (les écrans : frigovue.js) =====================
// Version du 25/12 : le frigo est relié au journal, aux recettes, aux courses et au profil, et ne dérange personne.
// Documents (hors ligne, synchronisés et sauvegardés comme les autres) :
//  "fridge"    inchangé ; champs facultatifs en plus sur un produit : kind, expAuto, opened, lvl, frozen (jour), thaw (jour)
//  "fridgelog" {items:[{id,t,day,act:"mange"|"jete"|"congele"|"ajout",name,g,cost,cur,jrnl,…}]} : 12 mois au plus
//  "fridgecfg" {on,tour,hint,look,ask,jr,ac,notif}
// Les durées viennent de conservation.js (csProp…) ; sans lui, aucune date n'est inventée.
// « var » : ce fichier est lu avant le 1er dessin.
var FG_SOON = 3;                        // « à finir vite » : 3 jours ou moins
var FG_MUCH = { jours: 4, sur: 14 };    // « beaucoup utilisé » : au moins 4 jours différents sur 14 (à valider)
var FG_BAR = 5000;                      // la barre après un geste reste 5 s
var FG_LVLS = [["plein", "Plein"], ["entame", "Entamé"], ["presque", "Presque fini"]];
var FG_ZONES = [["frigo", "🧊", "Frigo"], ["congel", "❄️", "Congélo"], ["placard", "🗄️", "Placard"]];
var FG_ICONS = [[/\boeuf/, "🥚"], [/epinard|salade|laitue|mache|roquette|blette/, "🥬"], [/brocoli/, "🥦"], [/chou/, "🥬"], [/carotte/, "🥕"], [/tomate(?!.*sauce)/, "🍅"], [/concombre|cornichon|courgette/, "🥒"], [/poivron/, "🫑"], [/champignon/, "🍄"], [/oignon|echalote/, "🧅"], [/\bail\b/, "🧄"], [/avocat/, "🥑"], [/aubergine/, "🍆"], [/mais\b/, "🌽"], [/patate douce/, "🍠"], [/pomme de terre|pommes de terre/, "🥔"], [/haricot|petits pois|edamame/, "🫛"], [/lentille|pois chiche/, "🫘"],
  [/banane/, "🍌"], [/pomme/, "🍎"], [/poire/, "🍐"], [/orange|clementine|mandarine/, "🍊"], [/citron/, "🍋"], [/fraise|framboise/, "🍓"], [/myrtille/, "🫐"], [/raisin/, "🍇"], [/kiwi/, "🥝"], [/ananas/, "🍍"], [/mangue/, "🥭"], [/peche|abricot|nectarine/, "🍑"], [/pasteque|melon/, "🍉"], [/cerise/, "🍒"],
  [/poulet|dinde|volaille/, "🍗"], [/jambon|lardon|bacon|saucisse|chorizo/, "🥓"], [/crevette|gambas/, "🦐"], [/thon|sardine|maquereau/, "🥫"], [/saumon|poisson|cabillaud|colin|truite|merlu/, "🐟"], [/boeuf|steak|veau|porc|agneau|viande/, "🥩"],
  [/beurre de cacah|cacahuete/, "🥜"], [/beurre/, "🧈"], [/fromage blanc|yaourt|skyr|petit.suisse|kefir|creme dessert/, "🥛"], [/fromage|emmental|mozza|parmesan|comte|gruyere|feta|chevre|cheddar|gouda/, "🧀"], [/lait\b|creme/, "🥛"],
  [/\briz\b/, "🍚"], [/pate|spaghetti|nouille|macaroni|penne/, "🍝"], [/pain|baguette|brioche/, "🍞"], [/avoine|cereale|muesli|granola/, "🥣"], [/farine|semoule|quinoa|boulgour|ble\b/, "🌾"], [/tortilla|wrap/, "🫓"], [/huile|olive/, "🫒"], [/conserve|sauce/, "🥫"], [/miel/, "🍯"], [/confiture|bocal/, "🫙"], [/chocolat/, "🍫"], [/cafe/, "☕"], [/\bthe\b|tisane/, "🍵"], [/sel|epice|poivre|paprika|curry|cumin/, "🧂"], [/noix|amande|noisette/, "🌰"], [/tofu/, "🧊"], [/jus|soda|coca/, "🧃"], [/eau\b/, "💧"], [/chili|ragout|bolognaise|gratin|soupe|plat/, "🍲"]];
var FG_CATI = { laitier: "🥛", viande: "🥩", poisson: "🐟", oeufs: "🥚", legume: "🥬", fruit: "🍎", fromage: "🧀", boisson: "🧃", sauce: "🥫", feculent: "🍞", surgele: "❄️", autre: "🍽️" };
function fgIcon(name, cat) { const n = normN(name); for (const [re, e] of FG_ICONS) if (re.test(n)) return e; return FG_CATI[cat || guessCat(name || "")] || "🍽️"; }

// ---------- quantités lisibles (unités du pays : livres et gallons aux États-Unis) ----------
function fgUS() { try { return typeof alCountry === "function" && alCountry() === "US"; } catch (e) { return false; } }
function fgNum(n, d = 1) { const k = 10 ** d; return String(Math.round((+n || 0) * k) / k).replace(".", ","); }
function fgLiquid(name) { const n = normN(name); return /^(lait|jus|soda|coca|eau|biere|vin|huile|boisson|the glace|limonade|creme (fraiche )?liquide|sirop|vinaigre)\b/.test(n) && !/poudre|lait concentre/.test(n); }
function fgWord(name, n) { // le mot de la pièce : pot, boîte, pavé…
  const x = normN(name), p = n > 1;
  if (/yaourt|skyr|petit.suisse|creme dessert|fromage blanc/.test(x)) return p ? "pots" : "pot";
  if (/thon|sardine|maquereau|conserve|pois chiche|mais\b/.test(x)) return p ? "boîtes" : "boîte";
  if (/saumon|cabillaud|colin/.test(x)) return p ? "pavés" : "pavé";
  return p ? "pièces" : "pièce";
}
function fgAmt(name, q, unit) { // 200 g · 1,5 kg · 1,5 L · 3 pots
  if (unit === "pc") return `${fgNum(q)} ${fgWord(name, q)}`;
  const liq = fgLiquid(name);
  if (fgUS()) {
    if (liq) { const gal = q / 3785.4; return gal >= 0.24 ? (Math.abs(gal - 0.5) < 0.03 ? "½ gal" : Math.abs(gal - 0.25) < 0.02 ? "¼ gal" : `${fgNum(gal, 2)} gal`) : `${fgNum(q / 29.57, 0)} fl oz`; }
    return q >= 453 ? `${fgNum(q / 453.592)} lb` : `${fgNum(q / 28.35)} oz`;
  }
  if (liq) return q >= 1000 ? `${fgNum(q / 1000, 2)} L` : q >= 100 && q % 10 === 0 ? `${fgNum(q / 10)} cl` : `${r0(q)} ml`;
  return q >= 1000 ? `${fgNum(q / 1000, 2)} kg` : `${r0(q)} g`;
}
function fgQty(it) { return fgAmt(it.name, it.qty, it.unit === "pc" ? "pc" : "g"); }
function fgG(it, q) { return it.unit === "pc" ? q * pcG(it) : q; }

// ---------- où, quelle sorte de date, combien de jours ----------
function fgStapleName(name, cat) { // riz, pâtes, huile, conserves, épices : on ne pèse pas
  if (typeof csStaple === "function") return !!csStaple(name, cat);
  const n = normN(name); if (/pain|brioche|frais|fraiche|banane|pomme de terre/.test(n)) return false;
  return cat === "feculent" || cat === "sauce" || /huile|vinaigre|farine|sucre|\bsel\b|epice|poivre|paprika|curry|cumin|conserve|thon|sardine|maquereau|lentille|pois chiche|haricots? (rouge|blanc)|avoine|cereale|cafe|\bthe\b|miel|confiture|levure|semoule|quinoa|noix|amande|proteine/.test(n);
}
function fgStaple(it) { return !!it && it.zone === "placard" && fgStapleName(it.name, it.cat || guessCat(it.name)); }
function fgLvl(it) { return FG_LVLS.some(l => l[0] === it.lvl) ? it.lvl : "entame"; } // produit d'avant le 25/12 : « Entamé »
function fgKind(it) {
  if (it.kind === "dlc" || it.kind === "ddm") return it.kind;
  const cat = it.cat || guessCat(it.name), z = it.zone || "frigo";
  if (typeof csKind === "function") { const k = csKind(it.name, cat, z); if (k === "dlc" || k === "ddm") return k; }
  return z !== "frigo" ? "ddm" : "dlc";
}
function fgProp(name, o) { // date proposée : { days, exp, kind } ou null (jamais inventée)
  if (typeof csProp !== "function") return null;
  let r = null; try { r = csProp(name, o); } catch (e) {}
  return r && r.days > 0 ? { days: r0(r.days), exp: addDays(todayKey(), r0(r.days)), kind: r.kind === "ddm" ? "ddm" : "dlc" } : null;
}
function fgZone(name, cat) { // l'endroit : habitude de la personne, sinon la catégorie
  const h = fgHabit(name); if (h && h.z) return h.z;
  if (typeof csZone === "function") { const z = csZone(name, cat); if (FRIDGE_ZONES[z]) return z; }
  if (cat === "surgele" || /surgel|congel/.test(normN(name))) return "congel";
  return fgStapleName(name, cat) || cat === "boisson" || /banane|oignon|pommes? de terre|patate/.test(normN(name)) ? "placard" : "frigo";
}
function fgWords() { let w = null; const c = typeof alCountry === "function" ? alCountry() : "FR"; try { w = typeof csWords === "function" ? csWords(c) : null; } catch (e) {}
  if (w && w.dlc && w.ddm) return w;
  return c === "US" ? { dlc: "use by", ddm: "best by" } : c === "ES" ? { dlc: "consumir antes de", ddm: "consumir preferentemente antes de" } : { dlc: "à consommer jusqu'au", ddm: "de préférence avant" }; }
function fgDur(d) { // 5 j · 4 sem. · 8 mois · 2 ans
  if (d < 14) return `${d} j`; if (d < 60) return `${r0(d / 7)} sem.`; if (d < 700) return `${r0(d / 30.4)} mois`; const a = r0(d / 365); return `${a} ans`;
}
function fgDurL(d) { return d === 1 ? "1 jour" : d < 14 ? `${d} jours` : d < 60 ? `${r0(d / 7)} semaines` : d < 700 ? `${r0(d / 30.4)} mois` : `${r0(d / 365)} ans`; }
function fgDay(k) { const d = parseKey(k), far = expDays({ exp: k }) > 60 || expDays({ exp: k }) < -300; return `${JOURS_LONG[d.getDay()]} ${d.getDate()}${far ? ` ${d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}` : d.getMonth() !== parseKey(todayKey()).getMonth() ? ` ${d.toLocaleDateString("fr-FR", { month: "long" })}` : ""}`; }
function fgShortDate(k) { const [y, m, d] = k.split("-"); const an = y !== todayKey().slice(0, 4); return fgUS() || I18N.lang === "en-US" ? (an ? `${+m}/${+d}/${y}` : `${m}/${d}`) : `${d}/${m}${an ? "/" + y : ""}`; } // mois d'abord aux États-Unis et pour qui lit l'appli en anglais des États-Unis ; la traduction n'y touche plus
// pastille : rouge aujourd'hui ou dépassé, orange demain, jaune 2-3 j, vert après ; bleu au congélo ; gris sans date.
// « De préférence avant » : jamais rouge, jamais « périmé ».
function fgPill(it) {
  const d = expDays(it), ddm = d != null && fgKind(it) === "ddm", a = it.expAuto ? "≈ " : "";
  if (d == null) return ["sans date", "gry"];
  if (d < 0) return ddm ? ["souvent bon après", "gry"] : ["périmé", "red"];
  if (it.zone === "congel") return [a + (d < 1 ? "aujourd'hui" : fgDur(d)), "blu"];
  if (d === 0) return ["aujourd'hui", ddm ? "org" : "red"];
  if (d === 1) return ["demain", "org"];
  return [a + fgDur(d), d <= FG_SOON ? "yel" : "grn"];
}
function fgUrgent(it) { const d = expDays(it); return d != null && d <= FG_SOON && it.zone !== "congel" && !fgStaple(it) && !(d < 0 && fgKind(it) === "ddm"); }
function fgLook(it) { const d = expDays(it); return d != null && d < 0 && fgKind(it) === "ddm"; } // « À regarder »
function fgByDate(a, b) { return (a.exp || "9999").localeCompare(b.exp || "9999"); }
// CONTRAT : produits à finir (frais seulement, le plus pressé d'abord) pour le Journal, l'Accueil et « Ma semaine »
function fridgeUrgent() { return fridgeItems().filter(fgUrgent).sort(fgByDate).map(i => Object.assign({}, i, { unit: i.unit || "g", zone: i.zone || "frigo", daysLeft: expDays(i) })); }

// ---------- réglages, historique ----------
function fgCfg() { return Store.get("fridgecfg", null) || {}; }
function fgCfgSet(o) { Store.set("fridgecfg", Object.assign(clone(fgCfg()), o)); }
function fgOn() { return fgCfg().on === true || fridgeItems().length > 0; } // des produits au frigo = déjà activé
function fgLogItems() { return (Store.get("fridgelog", null) || {}).items || []; } // le plus récent d'abord
// prix : celui que la personne a noté, sinon le prix moyen officiel de son pays (prixpays.js) ; inconnu = rien
function fgCost(name, g) { return g > 0 ? costOf(name, g, 0) : null; }
function fgLog(e) {
  const now = Date.now(), L = clone(fgLogItems()), c = e.act === "ajout" || e.act === "congele" ? null : fgCost(e.name, e.g || 0);
  const x = Object.assign({ id: uid(), t: now, day: todayKey(), jrnl: false }, e); Object.keys(x).forEach(k => { if (x[k] == null) delete x[k]; });
  if (c != null) { x.cost = Math.round(c * 100) / 100; x.cur = typeof pnCurrency === "function" ? pnCurrency() : "EUR"; }
  L.unshift(x); const min = addDays(todayKey(), -365);
  Store.set("fridgelog", { items: L.filter(i => i && i.day >= min) }); return x;
}
function fgLogSet(id, o) { const L = clone(fgLogItems()), x = L.find(i => i.id === id); if (x) { Object.assign(x, o); Store.set("fridgelog", { items: L }); } }
// jours où la personne s'est servie du frigo (gestes et ajouts, pas ce que le journal retire tout seul)
function fgUseDays() { const min = addDays(todayKey(), 1 - FG_MUCH.sur); return new Set(fgLogItems().filter(l => l.from !== "journal" && l.day >= min).map(l => l.day)).size; }
function fgAsk() { const c = fgCfg(); return !c.ask && c.on !== false && fgUseDays() >= FG_MUCH.jours; }

// ---------- habitudes : « Souvent dans ton frigo » ----------
var FG_START = [["œufs", 10, "pc", 60], ["lait demi-écrémé", 1000, "g"], ["blanc de poulet", 500, "g"], ["yaourt nature", 4, "pc", 125], ["brocoli", 1, "pc", 400], ["bananes", 6, "pc", 120], ["riz basmati", 1000, "g"], ["pâtes", 500, "g"]];
function fgHabits() {
  const M = new Map(), put = (n, o, w) => { const k = normN(n); if (!k) return; const x = M.get(k) || { name: n, n: 0 }; x.n += w; Object.keys(o).forEach(f => { if (x[f] == null && o[f] != null) x[f] = o[f]; }); M.set(k, x); };
  fgLogItems().filter(l => l.act === "ajout").forEach(l => put(l.name, { q: l.q, u: l.u, gp: l.gp, z: l.z }, 1));
  fridgeItems().forEach(i => put(i.name, { q: i.qty, u: i.unit || "g", gp: i.gPerPc, z: i.zone, cat: i.cat, per100: i.per100 }, 0.5));
  return [...M.values()].sort((a, b) => b.n - a.n);
}
function fgHabit(name) { const k = normN(name); return k ? fgHabits().find(h => normN(h.name) === k) || null : null; }
function fgOften() {
  const H = fgHabits(), ok = n => pnJuge({ name: n }).etat !== "interdit";
  const start = FG_START.filter(s => ok(s[0]) && !H.some(h => normN(h.name) === normN(s[0]))).map(s => ({ name: s[0], q: s[1], u: s[2], gp: s[3], n: 0 }));
  return [...H.slice(0, 12), ...start].slice(0, Math.max(8, Math.min(12, H.length)));
}
// une fiche toute prête : quantité et endroit habituels, date proposée
function fgDraft(name, o = {}) {
  const h = fgHabit(name) || {}, cat = o.cat || h.cat || guessCat(name), zone = o.zone || fgZone(name, cat);
  const f = o.per100 ? null : czMatch(allFoods(), name), unit = o.unit === "pc" || o.unit === "g" ? o.unit : null;
  const gp = o.gPerPc || h.gp || (f && f.unit) || null, d = { name: name.trim(), cat, zone, gPerPc: gp, per100: o.per100 || h.per100 || null, micro100: o.micro100 || null };
  if (o.qty > 0) { d.qty = o.qty; d.unit = unit || "g"; }
  else if (h.q > 0) { d.qty = h.q; d.unit = h.u || "g"; }
  else { const s = FG_START.find(x => normN(x[0]) === normN(name)); if (s) { d.qty = s[1]; d.unit = s[2]; d.gPerPc = d.gPerPc || s[3] || null; } else if (gp) { d.qty = 1; d.unit = "pc"; } else { d.qty = 500; d.unit = "g"; } }
  return fgDraftDate(d);
}
function fgDraftDate(d) { // recalcule la date proposée (endroit changé, nouveau produit)
  const p = fgProp(d.name, { cat: d.cat, zone: d.zone });
  d.lvl = fgStaple(d) ? d.lvl || "plein" : null; d.exp = p ? p.exp : null; d.expAuto = !!p; d.kind = p ? p.kind : fgKind({ name: d.name, cat: d.cat, zone: d.zone }); return d;
}
function fgDraftItem(d) { const o = { name: d.name, qty: d.qty, unit: d.unit, gPerPc: d.gPerPc || null, zone: d.zone, cat: d.cat, exp: d.exp || null, per100: d.per100 || null, micro100: d.micro100 || null };
  if (d.exp) { o.kind = d.kind; if (d.expAuto) o.expAuto = true; } if (d.lvl) o.lvl = d.lvl; if (d.zone === "congel") o.frozen = todayKey(); return o; }

// ---------- gestes : mangé, jeté, congelé, ouvert (chaque geste s'annule exactement) ----------
function fgSnap(...keys) { return keys.map(k => [k, Store.get(k, null) == null ? null : clone(Store.get(k, null))]); }
const fgEq = (a, b) => JSON.stringify(a) === JSON.stringify(b), fgObj = x => !!x && typeof x === "object" && !Array.isArray(x), fgIds = x => Array.isArray(x) && x.every(i => fgObj(i) && i.id != null);
// Annuler défait seulement ce que le geste a changé (avant b, après a), sur l'état du moment (cur) : ce qui est arrivé entre-temps
// (autre appareil, autre écran) reste. Une quantité rend la part du geste ; un champ changé depuis n'est pas touché.
function fgRevert(cur, b, a, key) {
  if (fgEq(b, a)) return cur;
  if (fgEq(cur, a)) return b === undefined ? undefined : clone(b);
  if (/^(qty|left|own|g|pc)$/.test(key || "") && [cur, a].every(x => typeof x === "number")) return Math.max(0, Math.round((cur + (+b || 0) - a) * 100) / 100);
  if (fgIds(cur) && fgIds(b || []) && fgIds(a || [])) {
    const B = new Map((b || []).map(i => [i.id, i])), A = new Map((a || []).map(i => [i.id, i])), out = [];
    cur.forEach(i => { const x = B.get(i.id), y = A.get(i.id); if (x && y) out.push(fgRevert(i, x, y)); else if (!y || x) out.push(i); else { const r = fgKeep(i, y); if (r) out.push(r); } });
    (b || []).forEach((i, n) => { if (!A.has(i.id) && !out.some(o => o.id === i.id)) out.splice(Math.min(n, out.length), 0, clone(i)); }); return out;
  }
  if (fgObj(cur) && fgObj(a) && (b == null || fgObj(b))) { const o = Object.assign({}, cur); new Set([...Object.keys(b || {}), ...Object.keys(a)]).forEach(k => { const v = fgRevert(cur[k], (b || {})[k], a[k], k); if (v === undefined) delete o[k]; else o[k] = v; }); return o; }
  return cur;
}
function fgKeep(cur, y) { // ligne créée par le geste : elle part, sauf ce que quelqu'un y a ajouté depuis
  if (fgEq(cur, y)) return null;
  if (fgObj(cur.srcs)) { const o = clone(cur); Object.keys(y.srcs || {}).forEach(k => { if (fgEq(o.srcs[k], y.srcs[k])) delete o.srcs[k]; }); return Object.keys(o.srcs).length || o.own || o.hand || o.done ? o : null; }
  const q = (+cur.qty || 0) - (+y.qty || 0); return y.qty > 0 && q > 0.05 ? Object.assign({}, cur, { qty: Math.round(q * 100) / 100 }) : null;
}
const fgVide = k => /^d-/.test(k) ? { entries: [], acts: [] } : { items: [] };
function fgSnapEnd(snap) { return snap.map(x => x.length > 2 ? x : [...x, Store.get(x[0], null) == null ? null : clone(Store.get(x[0], null))]); } // l'état juste après le geste
function fgBack0(snap) { snap.forEach(([k, b, a]) => { const cur = Store.get(k, null), v = fgRevert(cur == null ? fgVide(k) : cur, b == null ? fgVide(k) : b, a == null ? fgVide(k) : a); if (!fgEq(cur, v)) Store.set(k, v); }); }
// retire q (dans l'unité du produit ; null = tout) ; placard : descend d'un cran, « Presque fini » → fini
function fgTake(id, q, act, more) {
  const items = clone(fridgeDoc().items || []), x = items.find(i => i.id === id); if (!x || !(x.qty > 0)) return null;
  const was = x.qty, all = q == null || !(q < was - 0.05), n = all ? was : Math.max(0, q); if (!(n > 0)) return null;
  const g = r0(fgG(x, n)); x.qty = all ? 0 : Math.round((was - n) * 100) / 100;
  saveFridgeItems(items.filter(i => i.qty > 0));
  const log = fgLog(Object.assign({ act, name: x.name, g, from: "frigo", fin: all }, more)); if (!all) { S.fgWas = S.fgWas || {}; S.fgWas[id] = was; }
  return { it: x, was, n, g, all, left: x.qty, log };
}
function fgFood(it) { // valeurs de l'aliment : les siennes, sinon une fiche du même aliment (« épinards frais » = « Épinards ») ; jamais un à-peu-près
  if (it.per100) return { name: it.name, per100: it.per100, micro100: it.micro100, src: "frigo" };
  const key = s => normN(s).split(/[^a-z0-9%]+/).filter(w => w && !/^(frais|fraiche|fraiches|rape|rapee|cru|crue|crus|crues|entier|entiere|entiers|bio|de|d|du|la|le|les|en|et|a|l)$/.test(w)).map(w => w.replace(/(s|x)$/, "")).sort().join(" ");
  const k = key(it.name); if (!k) return null; const alt = typeof alSameFood === "function" ? alSameFood(it.name) : [], same = f => f && f.per100 && (key(f.name) === k || alt.includes(f.name));
  const L = [...allFoods(), ...searchFoods(it.name).slice(0, 25)].filter(same), n = normN(it.name), raw = /viande|poisson/.test(it.cat || guessCat(it.name)) && !/cuit|jambon|saucisson/.test(n);
  // la viande et le poisson du frigo sont pesés crus : la fiche « cru » d'abord
  return (raw && (L.find(f => /\bcru/i.test(f.name)) || searchFoods(it.name + " cru").slice(0, 10).find(f => same(f) && /\bcru/i.test(f.name)))) || L.find(f => normN(f.name) === n) || L.find(f => !/cuit|bouilli|poele/i.test(normN(f.name))) || L[0] || null;
}
function fgMeal(h = new Date().getHours() + new Date().getMinutes() / 60) { return h >= 4 && h < 10.5 ? "Petit-déj" : h >= 10.5 && h < 15 ? "Déjeuner" : h >= 15 && h < 18.5 ? "Collation" : "Dîner"; }
var FG_MEAL_TXT = { "Petit-déj": "✓ Mangé · noter au petit-déjeuner", "Déjeuner": "✓ Mangé · noter au déjeuner", "Collation": "✓ Mangé · noter à la collation", "Dîner": "✓ Mangé · noter au dîner" };
// note au journal d'aujourd'hui sans jamais repasser par le frigo (déjà retiré)
function fgNoteFood(food, g, meal, logId, k = todayKey()) {
  const d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || []; const e = makeEntry(food, g, meal || ""); d.entries.push(e); saveDay(k, d);
  if (logId) fgLogSet(logId, { jrnl: true, e: e.id }); return e;
}
// entrer au congélateur, en sortir : la date est toujours recalculée, quel que soit le chemin (geste, bouton, « Modifier »)
function fgToIce(x) { const p = fgProp(x.name, { cat: x.cat || guessCat(x.name), zone: "congel" }); x.zone = "congel"; x.frozen = todayKey(); ["opened", "thaw", "lvl"].forEach(k => delete x[k]); x.exp = p ? p.exp : null; x.expAuto = !!p; x.kind = "ddm"; }
function fgOutIce(x, zone) { const p = fgProp(x.name, { cat: x.cat === "surgele" ? guessCat(x.name.replace(/surgel\S*/i, "")) : x.cat || guessCat(x.name), zone: "frigo", opened: true, thawed: true }); x.zone = zone || "frigo"; delete x.frozen; delete x.thaw; x.exp = p ? p.exp : null; x.expAuto = !!p; x.kind = "dlc"; }
function fgFreeze(id) {
  const items = clone(fridgeDoc().items || []), x = items.find(i => i.id === id); if (!x) return null;
  fgToIce(x); saveFridgeItems(items); fgLog({ act: "congele", name: x.name, g: r0(fgG(x, x.qty)), from: "frigo" }); return x;
}
function fgThawed(id) { // sorti du congélateur : au frigo, à finir vite (durée d'un produit ouvert, si elle est connue)
  const items = clone(fridgeDoc().items || []), x = items.find(i => i.id === id); if (!x) return null;
  fgOutIce(x); saveFridgeItems(items); return x;
}
function fgOpenedToday(id) { // ouvert : la date se raccourcit, jamais l'inverse
  const items = clone(fridgeDoc().items || []), x = items.find(i => i.id === id); if (!x) return null;
  const p = fgProp(x.name, { cat: x.cat || guessCat(x.name), zone: x.zone || "frigo", opened: true }); x.opened = todayKey();
  // « de préférence avant » vaut pour un paquet fermé : une fois ouvert, la date devient stricte (et si elle était déjà passée, elle repart d'aujourd'hui)
  const ddm = x.exp && fgKind(x) === "ddm"; if (p && (!x.exp || p.exp < x.exp || (ddm && p.kind === "dlc" && expDays(x) < 0))) { x.exp = p.exp; x.expAuto = true; x.kind = p.kind; } else if (p && ddm && p.kind === "dlc") x.kind = "dlc"; if (fgStaple(x) && fgLvl(x) === "plein") x.lvl = "entame"; saveFridgeItems(items); return x;
}
// placard : « Presque fini » ajoute le produit à la liste de courses tout seul ; revenir en arrière l'enlève s'il n'est là que pour ça
function fgSetLvl(id, l) {
  const items = clone(fridgeDoc().items || []), x = items.find(i => i.id === id); if (!x || !FG_LVLS.some(v => v[0] === l)) return null;
  x.lvl = l; if (!(x.qty > 0)) x.qty = 1; saveFridgeItems(items); fgShopLow(x, l === "presque" && !fgSpare(x)); return x;
}
const fgSpare = x => fridgeLots(x.name).some(i => i.id !== x.id && fgStaple(i) && fgLvl(i) !== "presque"); // un autre paquet pas presque fini : rien à racheter
function fgShopLow(x, on) { shopSync("low:" + normN(x.name), "presque fini au placard", on ? [{ name: x.name, low: true }] : []); }
function fgShopHas(name) { return shopAll().some(s => !s.done && normN(s.name) === normN(name)); }

// ---------- « Déjà noté depuis le frigo ? » : ne rien compter deux fois ----------
// Pendant l'ajout d'un aliment au journal d'aujourd'hui (frigovue.js), fridgeConsume demande ici si le même produit a déjà été
// marqué « Mangé » depuis le frigo le même jour. Si oui, rien n'est retiré : la question est posée juste après. Quand l'écran n'a pas
// prévenu (repas de la semaine, recette, copie, préparation), fridgeConsume la pose lui-même. S.fgDup : liste = surveillé ; false = ne pas demander.
function fgSame(a, b) { if (czMatch([{ name: a }], b)) return true; const alt = typeof alSameFood === "function" ? alSameFood(b) : []; return alt.some(x => normN(x) === normN(a)); }
function fgDupOf(name) { const k = todayKey(); const q = [...(S.fgDup || []), ...(S.fgDupQ || [])]; return fgLogItems().find(l => l.day === k && l.act === "mange" && l.from === "frigo" && !l.res && (l.part ? normN(l.name) === normN(name) : fgSame(l.name, name)) && !q.some(h => h.log === l.id)) || null; }
function fgDupHit(name, g) { if (S.fgDup === false) return false; const l = fgDupOf(name); if (!l) return false; if (!S.fgDup) { if (S.day !== todayKey()) return false; fgDupLater(); } S.fgDup.push({ name, g, log: l.id }); return true; }
// même = compté une seule fois, et le frigo ne rebouge pas. La ligne écrite par le frigo existe encore : l'aliment saisi en double part (q.e),
// ou, si c'est un repas entier qui le contient, la ligne du frigo part. Elle a été effacée : rien n'est retiré, sinon le repas ne compterait plus.
function fgDupAnswer(q, same) {
  const l = fgLogItems().find(x => x.id === q.log);
  if (!same) { fgLogSet(q.log, { res: true }); const keep = S.fgDup; S.fgDup = false; fridgeConsume(q.name, q.g); S.fgDup = keep; return; }
  const has = !!(l && l.e) && (day(l.day).entries || []).some(e => e.id === l.e), out = has ? q.e || l.e : null;
  if (out) { const k = out === l.e ? l.day : q.day, d = clone(day(k)); d.entries = (d.entries || []).filter(e => e.id !== out && e.oilOf !== out); saveDay(k, d); }
  fgLogSet(q.log, has && out !== l.e ? { res: true } : { res: true, jrnl: true, e: has ? null : q.e || null });
}

// ---------- restes et préparations (document « batch », le même que l'onglet Plan) ----------
function fgLeft() { return batchItems().filter(b => b.left > 0).map(b => { let exp = b.exp || null, auto = false;
  if (!exp && b.date && typeof csProp === "function") { const p = fgProp("plat cuisiné", { cat: "plat", zone: "frigo" }); if (p) { exp = addDays(b.date, p.days); auto = true; } }
  return Object.assign({}, b, { exp, expAuto: auto, kind: "dlc" }); }).sort(fgByDate); }
function fgLeftTake(id, n, act, meal, k = todayKey()) { // une portion mangée = notée avec les vraies valeurs de la recette, sans rien retirer d'autre
  const d = clone(Store.get("batch", { items: [] })), b = (d.items || []).find(x => x.id === id); if (!b || !(b.left > 0)) return null;
  n = Math.min(n, b.left); b.left = Math.round((b.left - n) * 100) / 100; Store.set("batch", d);
  const g = (b.portionG || 100) * n, log = fgLog({ day: k, act, name: b.name, g: r0(g), from: "frigo", part: n, fin: !(b.left > 0) }); let e = null;
  if (act === "mange") { const u = b.portionG || 100, per100 = {}; ["kcal", "p", "c", "f"].forEach(x => { if (b.per[x] != null) per100[x] = b.per[x] / u * 100; }); /* fibres, sucres, sel, et valeurs absentes : inconnus, jamais « 0 » */ e = fgNoteFood({ name: b.name, per100, src: "batch" }, g, meal, log.id, k);
    if (b.pm) { const dd = clone(day(k)), x = dd.entries.find(y => y.id === e.id); if (x) { x.pm = b.pm; x.cuit = +b.portions || 1; saveDay(k, dd); } } } /* préparée pour un repas de Ma semaine : ce repas est noté */
  return { b, n, g, e, log };
}

// ---------- « Une recette avec ces N » : seulement si elle les utilise vraiment et respecte le profil ----------
function fgRecipeOk(r) { return pnJuge(r).etat !== "interdit"; }
function fgBestRecipe() {
  const U = fridgeUrgent(); if (!U.length) return null; const R = czRemaining();
  const L = czRecipes().filter(fgRecipeOk).map(r => { const A = czAvail(r.ings), ids = new Set(A.urgent.map(i => i.id)); return { r, A, n: ids.size, fit: czFit(r.per, R), have: A.n ? A.have / A.n : 0 }; })
    .filter(x => x.n > 0 && (x.have >= 0.5 || x.A.miss.length <= 1)).sort((a, b) => b.n - a.n || b.have - a.have || b.fit - a.fit);
  return L[0] || null;
}

// ---------- mon frigo du mois ----------
function fgMonth(k = todayKey()) {
  const m = k.slice(0, 7), pk = addDays(m + "-01", -1), pm = pk.slice(0, 7), L = fgLogItems(), of = x => L.filter(l => l.day.slice(0, 7) === x);
  const cur = of(m), prev = of(pm), T = cur.filter(l => l.act === "jete"), T0 = prev.filter(l => l.act === "jete"), fin = cur.filter(l => l.act === "mange" && l.fin).length;
  const by = {}; T.forEach(l => { const x = by[normN(l.name)] = by[normN(l.name)] || { name: l.name, n: 0 }; x.n++; });
  const C = new Map(); T.forEach(l => { if (l.cost != null) { const c = l.cur || "EUR"; C.set(c, (C.get(c) || 0) + +l.cost); } }); // un total par monnaie ; sans prix = compté à part
  return { m, pm, fin, thrown: T.length, cost: [...C].map(([cur, v]) => ({ cur, v })), noPrice: T.filter(l => l.cost == null).length, pct: fin + T.length ? Math.round(100 * fin / (fin + T.length)) : null,
    vs: T0.length ? Math.round(100 * (T.length - T0.length) / T0.length) : null, top: Object.values(by).sort((a, b) => b.n - a.n).slice(0, 3) };
}
function fgMoney(v, cur) { try { const c = cur || (typeof pnCurrency === "function" ? pnCurrency() : "EUR"); return v.toLocaleString("fr-FR", { style: "currency", currency: c }); } catch (e) { return eur(v); } }

// ---------- notifications (iPhone) : le matin si la personne l'a choisi, et « à sortir la veille » si elle l'a demandé ----------
// Nom envoyé à l'iPhone : son dictionnaire n'a pas les aliments (trop lourds), la page web les a. Un nom de la personne reste comme tapé (platVu) ;
// un aliment part déjà traduit, entre signes invisibles pour que l'iPhone ne le traduise pas une deuxième fois. En français, rien ne change.
function fgNotifNom(x) {
  const v = platVu(x); if (v !== x.name || typeof I18N === "undefined" || !I18N.chain.length) return v;
  const r = i18nTr(v, I18N.chain, I18N.lang); return r === v ? v : motVu(r);
}
function fgNotifData() {
  const c = fgCfg(), k = todayKey(), it = fridgeItems();
  const matin = c.notif && /^\d\d:\d\d$/.test(c.notif) ? { h: c.notif, days: [...Array(7)].map((_, i) => addDays(k, i)).map(d => ({ day: d, names: it.filter(x => x.exp === d && fgUrgent(Object.assign({}, x, { exp: k }))).map(fgNotifNom) })).filter(d => d.names.length) } : null;
  return { matin, sortir: it.filter(x => x.zone === "congel" && x.thaw && x.thaw > k).map(x => ({ id: x.id, name: fgNotifNom(x), day: x.thaw })) };
}
