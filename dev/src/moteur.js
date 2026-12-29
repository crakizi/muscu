// ===================== MOTEUR « MA SEMAINE » : calculs purs (ni écran, ni données enregistrées) =====================
// Construit une semaine de repas, la fait entrer dans un budget, la compare, la vérifie. Aucun service extérieur, aucun hasard :
// deux appels identiques donnent le même résultat. Les écrans sont dans semaine.js. Test : node dev/testmoteur.mjs.
// Garde-fous (cahier du 25/12) : jamais sous les protéines du jour, calories du jour gardées (± MT_TOL), aucun aliment que le profil
// interdit, aucun remplacement sans économie réelle, aucun chiffre inventé (valeurs = notre base d'aliments ; un aliment ou un prix
// inconnu n'est ni remplacé, ni choisi comme remplaçant, et il est signalé).
//
// ctx (préparé par semaine.js, ou par le test) :
//   days, meals (3 à 5), dayName(i), targets(i) → {kcal,p,c,f}, byId(id) et byName(nom) → fiche {name,per100,etat,fam} ou null,
//   no(nom, nom de la fiche, fiche) → raison (« Poisson ») ou null, price(nom) → {price, per:"kg"|"pc"} ou null, have(nom) → g déjà à la maison,
//   pieces(nom, pièces) → prix de ce qui manque ou null (aliment en pièces de poids inconnu), noted(di, mi) → repas déjà au journal,
//   reel(di) → {kcal,p,c,f} vraiment mangés ce jour-là (journal), facultatifs,
//   recipes (czRecipes), habits (mtHabits), skip(di, mi) → vrai si le repas est passé ou déjà noté.
const MT_TOL = 0.05; // calories du jour gardées à ± 5 % (la même règle que le plan de repas d'avant)
const MT_JOURS_JAMAIS = 21; // « ce que tu ne prends jamais » : il faut au moins 21 jours bien notés (3 aliments ou plus) sur 28

// Aliments utilisés pour construire et remplacer : [nom affiché, fiches de la base (Ciqual, USDA), fiche de secours (data.js), groupe,
// grammes mini, maxi, pas, poids d'une pièce, nom court]. Poids CRUS, ou tels qu'on les mange (boîte égouttée, laitages, pain).
const MT_FOODS = {
  poulet: ["Blanc de poulet", ["ciq:36017", "usda:2646170"], "Blanc de poulet (cru)", "prot", 80, 260, 10, 0, "Poulet"],
  cuisse: ["Cuisse de poulet sans peau", ["ciq:36024", "usda:173619"], null, "prot", 80, 280, 10, 0, "Cuisse de poulet"],
  dinde: ["Escalope de dinde", ["ciq:36304", "usda:174515"], null, "prot", 80, 260, 10, 0, "Dinde"],
  boeuf: ["Bœuf haché 5 %", ["ciq:6250", "usda:171790"], "Bœuf haché 5% (cru)", "prot", 80, 250, 10, 0, "Bœuf haché"],
  porc: ["Filet mignon de porc", ["ciq:28204", "usda:2646169"], null, "prot", 80, 250, 10, 0, "Filet mignon de porc"],
  oeuf: ["Œufs", ["ciq:22000"], "Œuf entier", "prot", 120, 300, 60, 60, "Œufs"],
  thon: ["Thon au naturel (boîte)", ["ciq:26039", "usda:334194"], "Thon au naturel (boîte)", "prot", 60, 200, 10, 0, "Thon"],
  saumon: ["Pavé de saumon", ["ciq:26036", "usda:2684441"], "Saumon (cru)", "prot", 80, 220, 10, 0, "Saumon"],
  sardine: ["Sardines à l'huile (boîte)", ["ciq:26034", "usda:175139"], "Sardines à l'huile égouttées", "prot", 60, 160, 10, 0, "Sardines"],
  cabillaud: ["Dos de cabillaud", ["ciq:26043", "usda:171955"], null, "prot", 100, 280, 10, 0, "Cabillaud"],
  tofu: ["Tofu nature", ["ciq:20904"], null, "prot", 80, 300, 10, 0, "Tofu"],
  seitan: ["Seitan", ["ciq:25598"], null, "prot", 80, 250, 10, 0, "Seitan"],
  edamame: ["Edamame surgelés", ["usda:168410"], null, "prot", 80, 300, 10, 0, "Edamame"],
  lentille: ["Lentilles vertes sèches", ["ciq:20585", "usda:2644283"], null, "sec", 40, 140, 10, 0, "Lentilles"],
  corail: ["Lentilles corail sèches", ["ciq:20535"], null, "sec", 40, 140, 10, 0, "Lentilles corail"],
  poischiche: ["Pois chiches (boîte)", ["ciq:20532", "usda:173800"], "Pois chiches (cuits)", "sec", 80, 300, 10, 0, "Pois chiches"],
  haricotrouge: ["Haricots rouges (boîte)", ["ciq:20524", "usda:174285"], "Haricots rouges (cuits)", "sec", 80, 300, 10, 0, "Haricots rouges"],
  riz: ["Riz blanc", ["ciq:9100", "usda:168877"], "Riz blanc (cru)", "fec", 30, 160, 5, 0, "Riz"],
  pates: ["Pâtes", ["ciq:9810", "usda:168927"], "Pâtes (crues)", "fec", 30, 170, 5, 0, "Pâtes"],
  semoule: ["Semoule de blé", ["ciq:9610", "usda:168933"], null, "fec", 30, 160, 5, 0, "Semoule"],
  boulgour: ["Boulgour de blé", ["ciq:9690", "usda:2710820"], null, "fec", 30, 160, 5, 0, "Boulgour"],
  quinoa: ["Quinoa", ["ciq:9340", "usda:168874"], null, "fec", 30, 160, 5, 0, "Quinoa"],
  pdt: ["Pommes de terre", ["ciq:4008", "usda:2346401"], null, "fec", 100, 600, 10, 0, "Pommes de terre"],
  patate: ["Patates douces", ["ciq:4101"], null, "fec", 100, 600, 10, 0, "Patates douces"],
  brocoli: ["Brocoli", ["ciq:20057", "usda:747447"], null, "leg", 100, 300, 10, 0, "Brocoli"],
  haricotvert: ["Haricots verts", ["ciq:20061", "usda:2346400"], "Haricots verts", "leg", 100, 300, 10, 0, "Haricots verts"],
  courgette: ["Courgettes", ["ciq:20020", "usda:169291"], "Courgette", "leg", 100, 300, 10, 0, "Courgettes"],
  carotte: ["Carottes", ["ciq:20009", "usda:2258586"], "Carotte", "leg", 80, 300, 10, 0, "Carottes"],
  epinard: ["Épinards", ["ciq:20059"], "Épinards", "leg", 100, 300, 10, 0, "Épinards"],
  tomate: ["Tomates", ["ciq:20385"], "Tomate", "leg", 100, 300, 10, 0, "Tomates"],
  champignon: ["Champignons de Paris", ["ciq:20056"], "Champignons", "leg", 80, 300, 10, 0, "Champignons"],
  poivron: ["Poivrons", ["ciq:20041", "usda:2258590"], "Poivron", "leg", 80, 300, 10, 0, "Poivrons"],
  salade: ["Salade verte", ["ciq:25604"], "Salade verte", "leg", 50, 150, 10, 0, "Salade verte"],
  banane: ["Banane", ["ciq:13005"], "Banane", "fruit", 60, 240, 60, 120, "Banane"],
  pomme: ["Pomme", ["ciq:13039"], "Pomme", "fruit", 75, 300, 75, 150, "Pomme"],
  orange: ["Orange", ["ciq:13034", "usda:169918"], "Orange", "fruit", 75, 300, 75, 150, "Orange"],
  skyr: ["Skyr nature", ["ciq:19724", "usda:330137"], "Skyr / yaourt protéiné", "lait", 100, 400, 25, 0, "Skyr"],
  fromageblanc: ["Fromage blanc 0 %", ["ciq:19644"], "Fromage blanc 0%", "lait", 100, 400, 25, 0, "Fromage blanc"],
  yaourt: ["Yaourt nature", ["ciq:19593", "usda:170886"], "Yaourt nature", "lait", 125, 375, 125, 125, "Yaourt"],
  dessertsoja: ["Dessert au soja nature", ["ciq:19693"], null, "lait", 100, 400, 25, 0, "Dessert au soja"],
  lait: ["Lait demi-écrémé", ["ciq:19033", "usda:746778"], "Lait demi-écrémé", "boire", 100, 400, 25, 0, "Lait"],
  boissonsoja: ["Boisson au soja nature", ["ciq:18900", "usda:1999630"], null, "boire", 100, 500, 25, 0, "Boisson au soja"],
  avoine: ["Flocons d'avoine", ["ciq:32140"], "Flocons d'avoine", "avoine", 30, 130, 5, 0, "Flocons d'avoine"],
  paincomplet: ["Pain complet", ["ciq:7110", "usda:172690"], "Pain complet", "pain", 30, 180, 10, 0, "Pain complet"],
  galetteriz: ["Galettes de riz", ["ciq:7352", "usda:170250"], null, "pain", 20, 100, 10, 10, "Galettes de riz"],
  huile: ["Huile d'olive", ["ciq:17270", "usda:171413"], "Huile d'olive", "huile", 5, 25, 1, 0, "Huile d'olive"],
  amande: ["Amandes", ["ciq:15000", "usda:2346393"], "Amandes", "gras", 10, 60, 5, 0, "Amandes"],
  noix: ["Noix", ["ciq:15005"], "Noix", "gras", 10, 60, 5, 0, "Noix"],
  tournesol: ["Graines de tournesol", ["ciq:15011", "usda:170563"], null, "gras", 10, 60, 5, 0, "Graines de tournesol"],
  cacahuete: ["Beurre de cacahuète", ["ciq:15202", "usda:2262072"], "Beurre de cacahuète", "gras", 10, 60, 5, 0, "Beurre de cacahuète"],
  avocat: ["Avocat", ["ciq:13004", "usda:171706"], "Avocat", "avocat", 50, 150, 25, 0, "Avocat"],
  emmental: ["Emmental", ["ciq:12115", "usda:746767"], "Emmental", "fromage", 20, 60, 10, 0, "Emmental"],
  jambon: ["Jambon blanc", ["ciq:28900"], "Jambon blanc", "jambon", 30, 120, 30, 30, "Jambon blanc"]
};
// Repas simples (aliments ci-dessus, un filet d'huile en plus midi et soir). L'ordre compte : les plus courants d'abord.
const MT_REPAS = {
  "Petit-déj": ["avoine skyr banane amande", "paincomplet oeuf orange", "avoine lait pomme noix", "paincomplet cacahuete fromageblanc banane", "avoine fromageblanc banane noix", "galetteriz cacahuete skyr banane", "galetteriz oeuf orange", "avoine boissonsoja banane cacahuete", "paincomplet cacahuete dessertsoja banane", "galetteriz cacahuete dessertsoja banane", "avoine boissonsoja pomme tournesol", "galetteriz avocat banane tournesol", "paincomplet avocat orange tournesol"],
  "Collation": ["skyr pomme amande", "fromageblanc banane noix", "paincomplet jambon pomme", "yaourt orange amande", "galetteriz cacahuete banane", "dessertsoja pomme amande", "dessertsoja banane cacahuete", "fromageblanc pomme galetteriz", "galetteriz emmental pomme", "banane tournesol", "pomme amande", "paincomplet avocat pomme"],
  "Repas": ["poulet riz brocoli", "boeuf pates tomate", "thon riz tomate", "oeuf pdt haricotvert", "dinde semoule courgette", "saumon riz epinard", "lentille riz carotte", "porc pdt haricotvert", "cabillaud pdt brocoli", "poulet pates courgette", "poischiche semoule poivron", "boeuf haricotrouge riz poivron", "thon pates courgette", "oeuf riz champignon", "dinde quinoa brocoli", "cuisse patate haricotvert", "tofu riz poivron", "saumon pdt haricotvert", "sardine pdt salade", "corail riz epinard", "cabillaud riz courgette", "porc riz carotte", "tofu quinoa brocoli", "seitan pates champignon", "tofu lentille riz carotte", "seitan haricotrouge riz poivron", "seitan poischiche semoule courgette", "tofu corail riz epinard", "cuisse boulgour carotte", "oeuf lentille tomate", "oeuf patate epinard", "haricotrouge riz poivron", "poischiche quinoa tomate", "lentille patate epinard", "poulet boulgour poivron", "boeuf pdt carotte", "edamame riz carotte", "edamame lentille quinoa poivron", "tofu seitan riz poivron", "seitan lentille quinoa brocoli"]
};
const MT_SLOTS = { 3: ["Petit-déj", "Déjeuner", "Dîner"], 4: ["Petit-déj", "Déjeuner", "Collation", "Dîner"], 5: ["Petit-déj", "Collation", "Déjeuner", "Collation", "Dîner"] };
const MT_BASE_G = { prot: 150, sec: 80, fec: 80, leg: 180, fruit: 120, lait: 200, boire: 250, avoine: 70, pain: 70, huile: 10, gras: 20, avocat: 75, fromage: 30, jambon: 60 }; // grammes de départ pour 2 300 kcal
const MT_K = ["kcal", "p", "c", "f"];
const mtNorm = s => String(s || "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const mtR1 = x => Math.round(x * 100) / 100;
const mtCopy = x => JSON.parse(JSON.stringify(x));
const mtMidi = meal => /^(d[ée]j|d[îi]n|lunch|repas)/i.test(meal || ""); // repas principal (pas petit-déj ni collation)
let _mtLab = null;
function mtKey(name) { if (!_mtLab) { _mtLab = new Map(); Object.keys(MT_FOODS).forEach(k => _mtLab.set(mtNorm(MT_FOODS[k][0]), k)); } return _mtLab.get(mtNorm(name)) || null; }
const mtOkFood = f => !!(f && f.per100 && +f.per100.kcal >= 0 && f.per100.p != null && f.per100.c != null && f.per100.f != null);
// fiche d'un aliment du moteur : la base du pays, sinon les 86 aliments de l'app ; rien si aucune ne le connaît
function mtFiche(k, ctx) { const F = MT_FOODS[k]; if (!F) return null; for (const id of F[1]) { const f = ctx.byId && ctx.byId(id); if (mtOkFood(f)) return f; } const g = F[2] && ctx.byName && ctx.byName(F[2]); return mtOkFood(g) ? g : null; }
function mtResolve(name, ctx) { const k = mtKey(name), f = (k && mtFiche(k, ctx)) || (ctx.byName && ctx.byName(name)); return mtOkFood(f) ? f : null; }
const mtFoodOf = (i, ctx) => i && i.per100 && i.per100.kcal != null ? i : mtResolve(i && i.name, ctx);
// i : l'ingrédient ou l'aliment du journal ; son étiquette (allergènes) compte avant celle de la fiche trouvée par son nom
const mtNo = (name, f, ctx, i) => (ctx.no && ctx.no(name, (f && f.name) || name, i && Array.isArray(i.allergens) && i.allergens.length ? i : f)) || null;
const mtMemo = ctx => { const F = {}, id = ctx.byId, no = ctx.no; // fiches et interdits relus une seule fois par calcul
  return Object.assign({}, ctx, { byId: id && (x => x in F ? F[x] : (F[x] = id(x))), no: no && ((a, b, f) => { const k = "no " + a + "|" + b + "|" + ((f && f.allergens) || ""); return k in F ? F[k] : (F[k] = no(a, b, f)); }) }); };
const mtShort = name => { const k = mtKey(name); return k ? MT_FOODS[k][8] : String(name || "").replace(/\s*\(.*?\)/g, "").trim(); };
// « Poulet, riz et brocoli » : les 4 premiers aliments, sans l'huile
function mtName(ings) { const l = ings.filter(i => !i.sup && mtKey(i.name) !== "huile").slice(0, 4).map((i, n) => { const s = mtShort(i.name); return n ? s.charAt(0).toLowerCase() + s.slice(1) : s; }); return l.length < 2 ? l[0] || "Repas" : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]; }
// total d'une journée : sans les repas retirés (« autre chose ce jour-là »)
const mtSum = d => d.meals.reduce((t, m) => { if (!m.other) MT_K.forEach(k => t[k] += +m[k] || 0); return t; }, { kcal: 0, p: 0, c: 0, f: 0 });
// LE total d'un jour du plan : ce qui a vraiment été mangé (journal) + les repas encore prévus. sauf : repas laissé de côté (qu'on remplace)
function mtJour(d, di, ctx, sauf) {
  const t = mtSum({ meals: d.meals.filter((m, mi) => mi !== sauf && !(ctx.noted && ctx.noted(di, mi))) }), r = ctx.reel && ctx.reel(di);
  if (r) MT_K.forEach(k => t[k] += +r[k] || 0); return t;
}
// objectif à tenir quand on change un repas : celui du jour ; si la journée en est déjà loin (repas retiré, écart mangé) : jamais moins bien
const mtPasPire = (t0, T) => Object.assign({}, T, { p: Math.min(T.p, t0.p), kcal: Math.abs(t0.kcal - T.kcal) > T.kcal * MT_TOL ? t0.kcal : T.kcal, c: 0, f: 0 });

// ---------- vérifier et compter ----------
// bad : protéines sous l'objectif, calories hors du jour, aliment interdit ; unknown : aliments absents de la base (signalés, pas bloquants)
function mtCheck(plan, ctx) {
  const days = [], bad = [], unknown = new Set();
  ((plan && plan.days) || []).forEach((d, di) => {
    const t = mtJour(d, di, ctx), T = ctx.targets(di), okP = !(T.p > 0) || t.p >= T.p - 0.05, okK = !(T.kcal > 0) || Math.abs(t.kcal - T.kcal) <= T.kcal * MT_TOL + 0.5;
    days.push(Object.assign(t, { day: d.day, target: T, okP, okK }));
    if (!okP) bad.push({ di, day: d.day, name: "protéines", why: "protéines" }); if (!okK) bad.push({ di, day: d.day, name: "calories", why: "calories" });
    d.meals.forEach((m, mi) => m.other || (m.ingredients || []).forEach(i => { const f = mtFoodOf(i, ctx); if (!f) unknown.add(i.name); const w = mtNo(i.name, f, ctx, i); if (w) bad.push({ di, mi, day: d.day, meal: m.meal, name: i.name, why: w }); }));
  });
  return { ok: !bad.length, days, bad, unknown: [...unknown] };
}
// quantités du plan : nom → grammes (sans les repas passés ou déjà notés)
function mtTotals(plan, ctx) { const t = new Map(); plan.days.forEach((d, di) => d.meals.forEach((m, mi) => { if (ctx && ctx.skip && ctx.skip(di, mi)) return; (m.ingredients || []).forEach(i => { if (+i.g > 0) t.set(i.name, (t.get(i.name) || 0) + +i.g); }); })); return t; }
// prix de ce qu'il reste à acheter pour un aliment (0 si tout est à la maison), null si on ne sait pas
function mtBuy(name, g, ctx) {
  const reste = g - (ctx.have ? +ctx.have(name) || 0 : 0); if (reste <= 0) return 0;
  const p = ctx.price && ctx.price(name); if (!p || !(p.price > 0)) return null;
  if (p.per === "pc") { const k = mtKey(name), u = +p.g || (k && MT_FOODS[k][7]) || 0; return u ? p.price * reste / u : null; }
  return p.price * reste / 1000;
}
// aliments comptés en pièces sans poids connu (« 2 galettes ») : nom → pièces
function mtPieces(plan, ctx) { const t = new Map(); plan.days.forEach((d, di) => d.meals.forEach((m, mi) => { if (ctx && ctx.skip && ctx.skip(di, mi)) return; (m.ingredients || []).forEach(i => { if (!(+i.g > 0) && +i.pc > 0) t.set(i.name, (t.get(i.name) || 0) + +i.pc); }); })); return t; }
function mtCost(plan, ctx) { let cost = 0; const unknown = [], T = mtTotals(plan, ctx), Q = mtPieces(plan, ctx), plus = (n, c) => { if (c == null) { if (!unknown.includes(n)) unknown.push(n); } else cost += c; };
  T.forEach((g, n) => plus(n, mtBuy(n, g, ctx))); Q.forEach((pc, n) => plus(n, ctx.pieces ? ctx.pieces(n, pc, T.get(n) || 0) : null)); const n = new Set([...T.keys(), ...Q.keys()]).size; return { cost, unknown, n, known: n - unknown.length }; }
// ce qui change entre deux plans : repas remplacés, aliments en plus et en moins (grammes)
function mtDiff(avant, apres) {
  const meals = [], A = avant ? mtTotals(avant) : new Map(), B = apres ? mtTotals(apres) : new Map(), more = [], less = [];
  const sig = m => m ? m.name + "|" + (m.ingredients || []).map(i => i.name + ":" + i.g).join(",") : "";
  ((apres && apres.days) || []).forEach((d, di) => d.meals.forEach((m, mi) => { const x = avant && avant.days[di] && avant.days[di].meals[mi]; if (sig(x) !== sig(m)) meals.push({ di, mi, day: d.day, meal: m.meal, from: x ? x.name : null, to: m.name }); }));
  new Set([...A.keys(), ...B.keys()]).forEach(n => { const v = (B.get(n) || 0) - (A.get(n) || 0); if (v > 0) more.push({ name: n, g: v, neuf: !A.has(n) }); else if (v < 0) less.push({ name: n, g: -v, fini: !B.has(n) }); });
  return { meals, more, less };
}

// ---------- équilibrer une journée ----------
// it : { per (pour 100 g), g, base, min, max, step } ; fixe = ce que le reste de la journée apporte déjà ; T = objectif du jour.
// Descente pas à pas : protéines d'abord, puis calories, puis glucides et lipides, en restant près des portions de départ.
function mtSolve(it, T, fixe) {
  const n = it.length, F = fixe || { kcal: 0, p: 0, c: 0, f: 0 }, U = it.map(x => MT_K.map(k => x.per[k] / 100)), hK = T.kcal * (1 + MT_TOL);
  // d'abord : est-ce possible ? (tout au minimum, puis on complète avec ce qui apporte le plus de protéines par calorie)
  let k0 = F.kcal, p0 = F.p; it.forEach((x, i) => { k0 += U[i][0] * x.min; p0 += U[i][1] * x.min; }); if (k0 > hK) return false;
  it.map((x, i) => i).filter(i => U[i][1] > 0).sort((a, b) => U[b][1] / (U[b][0] || 1e-6) - U[a][1] / (U[a][0] || 1e-6)).forEach(i => { const q = Math.min(it[i].max - it[i].min, (hK - k0) / (U[i][0] || 1e-6)); if (q > 0) { k0 += q * U[i][0]; p0 += q * U[i][1]; } });
  if (p0 < T.p) return false;
  const t = [F.kcal, F.p, F.c, F.f]; let dev = 0; const ec = (x, g) => { const e = (g - x.base) / x.base; return e * e; };
  it.forEach((x, i) => { for (let k = 0; k < 4; k++) t[k] += U[i][k] * x.g; dev += ec(x, x.g); });
  const cT = T.c > 0 ? 1 / T.c : 0, fT = T.f > 0 ? 1 / T.f : 0, pT = 1 / Math.max(T.p, 1), pV = T.p * 1.004 + 0.3;
  const J = (K, P, C, L, d) => { const p = Math.max(0, (pV - P) * pT), k = Math.max(0, Math.abs(K / T.kcal - 1) - 0.012), c = cT ? C * cT - 1 : 0, f = fT ? L * fT - 1 : 0; return 4000 * p * p + 20 * p + 3000 * k * k + 8 * c * c + 8 * f * f + 0.25 * d; };
  let cur = J(t[0], t[1], t[2], t[3], dev);
  const joue = (i, s) => { for (let k = 0; k < 4; k++) t[k] += U[i][k] * s; dev += ec(it[i], it[i].g + s) - ec(it[i], it[i].g); it[i].g += s; };
  for (let tour = 0; tour < 400; tour++) {
    let bj = cur - 1e-7, bi = -1, bs = 0, bk = -1, bq = 0;
    for (let i = 0; i < n; i++) { const x = it[i], u = U[i], d0 = dev - ec(x, x.g); for (const m of [1, -1, 4, -4]) { const s = m * x.step, g = x.g + s; if (g < x.min || g > x.max) continue; const j = J(t[0] + u[0] * s, t[1] + u[1] * s, t[2] + u[2] * s, t[3] + u[3] * s, d0 + ec(x, g)); if (j < bj) { bj = j; bi = i; bs = s; } } }
    if (bi < 0) for (let i = 0; i < n; i++) { const x = it[i], u = U[i], s = x.step, g = x.g + s; if (g > x.max) continue; const d0 = dev - ec(x, x.g) + ec(x, g);
      for (let q = 0; q < n; q++) { const y = it[q], v = U[q], r = -y.step, h = y.g + r; if (q === i || h < y.min) continue; const j = J(t[0] + u[0] * s + v[0] * r, t[1] + u[1] * s + v[1] * r, t[2] + u[2] * s + v[2] * r, t[3] + u[3] * s + v[3] * r, d0 - ec(y, y.g) + ec(y, h)); if (j < bj) { bj = j; bi = i; bs = s; bk = q; bq = r; } } }
    if (bi < 0) break; joue(bi, bs); if (bk >= 0) joue(bk, bq); cur = bj;
  }
  return t[1] >= T.p && Math.abs(t[0] - T.kcal) <= T.kcal * (MT_TOL - 0.002);
}
// modèle « poulet riz brocoli » → aliments prêts à équilibrer ; null si un aliment est inconnu ou interdit
function mtItems(tpl, slot, T, ctx) {
  const ks = tpl.split(" "), midi = mtMidi(slot), out = []; if (midi) ks.push("huile");
  const ech = Math.max(0.6, Math.min(1.6, T.kcal / 2300));
  for (const k of ks) { const F = MT_FOODS[k], f = mtFiche(k, ctx); if (!f || mtNo(F[0], f, ctx)) return null;
    let b = MT_BASE_G[F[3]] * (/^(pdt|patate)$/.test(k) ? 4 : k === "poischiche" || k === "haricotrouge" ? 1.8 : k === "salade" ? 0.5 : 1); if (F[3] === "prot" && !midi) b = 120; const mx = F[3] === "prot" && !midi ? 180 : F[5]; if (k === "galetteriz") b = 40; if (F[3] === "leg" || F[3] === "fruit") b = b / ech;
    const g = Math.max(F[4], Math.min(F[5], Math.round(b * ech / F[6]) * F[6])), gros = Math.max(1, Math.min(1.4, T.kcal / 2700)); // gros besoins : portions maxi un peu plus grandes
    out.push({ name: F[0], per: f.per100, g, base: g, min: F[4], max: Math.floor(mx * gros / F[6]) * F[6], step: F[6] }); }
  return out;
}
const mtMeal = (slot, ings, extra) => { const t = { kcal: 0, p: 0, c: 0, f: 0 }; ings.forEach(i => MT_K.forEach(k => t[k] += (+i.per[k] || 0) * i.g / 100)); MT_K.forEach(k => t[k] = mtR1(t[k]));
  return Object.assign({ meal: slot, name: "" }, t, { ingredients: ings.map(i => Object.assign({ name: i.name, g: i.g }, i.perso ? { per100: i.per } : {}, i.sup ? { sup: 1 } : {})) }, extra); };
// une recette = un bloc de portions (1 à 2, par demi-portion), ses grammes suivent
const mtRecItem = r => ({ rec: r, per: r.per, g: 100, base: 100, min: 100, max: 200, step: 50 });
const mtRecMeal = (slot, r, por) => { const t = {}; MT_K.forEach(k => t[k] = r.per[k] == null ? null : mtR1((+r.per[k] || 0) * por)); return Object.assign({ meal: slot, name: r.name }, t, { rid: r.id, por, ingredients: r.ings.filter(i => i.g > 0 || i.pc > 0).map(i => i.g > 0 ? { name: i.name, g: Math.round(i.g / (r.portions || 1) * por) } : { name: i.name, g: 0, pc: i.pc / (r.portions || 1) * por }) }); };
function mtRecOk(r, T, ctx) { return !!r && r.per && r.per.kcal >= 250 && r.per.p > 0 && r.per.kcal <= T.kcal * 0.5 && (r.ings || []).length > 0 && !mtNo(r.name, null, ctx) && r.ings.every(i => !mtNo(i.name, mtResolve(i.name, ctx), ctx, i)); }

// ---------- habitudes (journal des 4 dernières semaines) ----------
// jours : [{ day, entries:[{ meal, name, g, per100 }] }]. Rend { of, noted, full, enough, keep:[{meal,items,n,of}], daily, never, often }.
function mtHabits(jours, ctx) {
  const J = (jours || []).map(d => ({ day: d.day, es: (d.entries || []).filter(e => e && e.name && e.per100) })), N = J.filter(d => d.es.length), full = N.filter(d => d.es.length >= 3).length;
  const H = { of: J.length, noted: N.length, full, enough: full >= MT_JOURS_JAMAIS, keep: [], daily: [], never: [], often: [] };
  const med = l => { const s = l.slice().sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };
  const min = Math.max(4, Math.ceil(N.length / 2)), pris = new Set();
  const compte = es => { const m = new Map(); N.forEach((d, i) => es(d).forEach(e => { const k = mtNorm(e.name); let x = m.get(k); if (!x) m.set(k, x = { name: e.name, j: new Set(), g: [], per100: e.per100 }); if (x.j.has(i)) x.g[x.g.length - 1] += +e.g || 0; else { x.j.add(i); x.g.push(+e.g || 0); } x.per100 = e.per100; })); return m; };
  const item = x => ({ name: x.name, g: Math.round(med(x.g)), per100: x.per100 }), kc = i => (+i.per100.kcal || 0) * i.g / 100;
  ["Petit-déj", "Collation"].forEach(meal => {
    let l = [...compte(d => d.es.filter(e => e.meal === meal)).values()].filter(x => x.j.size >= min).sort((a, b) => b.j.size - a.j.size).slice(0, 5);
    const ens = l => [...(l[0] ? l[0].j : [])].filter(i => l.every(x => x.j.has(i))).length;
    while (l.length > 1 && ens(l) < Math.max(4, N.length * 0.4)) l = l.slice(0, -1);
    if (!l.length) return; const items = l.map(item), n = ens(l); items.forEach(i => pris.add(mtNorm(i.name)));
    // trop peu pour un repas entier (moins de 6 calories sur 10 de ce repas d'habitude) : gardé en plus, le reste du repas est composé
    const usuel = med(N.map(d => d.es.filter(e => e.meal === meal).reduce((t, e) => t + kc(e), 0)).filter(v => v > 0));
    if (items.reduce((t, i) => t + kc(i), 0) < Math.max(120, usuel * 0.6)) items.forEach((i, x) => H.daily.push(Object.assign(i, { meal, n: l[x].j.size, of: H.noted })));
    else H.keep.push({ meal, items, n, of: H.noted });
  });
  compte(d => d.es).forEach((x, k) => { if (pris.has(k)) return; if (x.j.size >= min && /^(cafe|the|cappuccino|latte|lait|jus|chocolat chaud|boisson)\b/.test(k)) H.daily.push(Object.assign(item(x), { meal: "Petit-déj", n: x.j.size, of: H.noted })); else if (x.j.size >= 3) H.often.push({ name: x.name, n: x.j.size }); });
  H.often.sort((a, b) => b.n - a.n);
  if (H.enough) H.never = ((ctx && ctx.families) || []).filter(f => !N.some(d => d.es.some(e => f.t(e.name)))).map(f => ({ id: f.id, l: f.l }));
  return H;
}

// ---------- construire une semaine ----------
// Rend { plan, why } : plan null quand c'est impossible (why « cible » : objectifs impossibles avec ces aliments ; « aliments » : base vide).
function mtBuild(ctx) {
  ctx = mtMemo(ctx);
  const n = Math.max(1, Math.min(14, ctx.days || 7)), slots = MT_SLOTS[ctx.meals] || MT_SLOTS[4], H = ctx.habits || {}, days = [];
  const vu = {}, bump = k => vu[k] = (vu[k] || 0) + 1, hier = new Set(), souvent = (H.often || []).map(x => " " + mtNorm(x.name) + " ");
  const aime = k => { const w = mtNorm(MT_FOODS[k][8]).split(" ")[0].replace(/s$/, ""); return souvent.some(s => s.includes(" " + w)) ? 1 : 0; }, chez = k => ctx.have && ctx.have(MT_FOODS[k][0]) > 0 ? 1 : 0;
  const recs = (ctx.recipes || []).filter(r => mtRecOk(r, ctx.targets(0), ctx)); let recN = 0;
  let vide = true, depart = 0; const faits = [];
  for (let i = 0; i < n; i++) {
    const T = ctx.targets(i), auj = new Set();
    const listes = {}; ["Petit-déj", "Collation", "Repas"].forEach(s => listes[s] = MT_REPAS[s].filter(t => mtItems(t, s, T, ctx))); if (listes.Repas.length) vide = false;
    const dens = t => { let k = 0, q = 0; mtItems(t, "Repas", T, ctx).forEach(g => { if (!g.rec) { k += g.per.kcal * g.max / 100; q += g.per.p * g.max / 100; } }); return q / Math.max(k, 1); };
    const range = (s, pris, fort) => listes[s].map((t, x) => { const ks = t.split(" "), tete = ks[0]; if (s === "Repas" ? pris.has(tete) || ks.some(k => MT_FOODS[k][3] === "prot" && pris.has(k)) : pris.has(t)) return null;
      const pts = 9 * (vu[t] || 0) + (s === "Repas" ? 2.5 * (vu["t:" + tete] || 0) + (hier.has(tete) ? 4 : 0) + 0.8 * ks.slice(1).reduce((a, k) => a + (vu["a:" + k] || 0), 0) + (pris.has("l:" + ks[ks.length - 1]) ? 2 : 0) : ks.some(k => MT_FOODS[k][3] === "prot" && pris.has(k)) ? 50 : 0) - 1.5 * ks.reduce((a, k) => a + aime(k), 0) / ks.length - 1.5 * chez(tete) + x * 0.12 + (ks.some(k => MT_RARE[k] && !aime(k)) ? 12 : 0) - (fort ? 400 * dens(t) : 0);
      return { t, pts }; }).filter(Boolean).sort((a, b) => a.pts - b.pts).map(x => x.t);
    const essai = (avecHab, avecRec, saut, fort, menu) => {
      const pris = new Set(), M = menu ? menu.map((t, x) => ({ tpl: t, items: mtItems(t, mtMidi(slots[x]) ? "Repas" : slots[x], T, ctx) })) : [];
      const midis = slots.map((s, x) => mtMidi(s) ? x : -1).filter(x => x >= 0);
      if (avecRec && recs.length && i % 3 === 1) { const r = recs[recN % recs.length]; if (vu["r:" + r.id] === undefined || vu["r:" + r.id] < 2) { M[midis[midis.length - 1]] = { items: [mtRecItem(r)], rec: r }; r.ings.forEach(g => { const k = mtKey(g.name); if (k) pris.add(k); }); } }
      let q = saut;
      slots.forEach((s, x) => { if (M[x] || !mtMidi(s)) return; const l = range("Repas", pris, fort); if (!l.length) return; const t = l[Math.min(q % 6, l.length - 1)]; q = Math.floor(q / 6); M[x] = { tpl: t, items: mtItems(t, "Repas", T, ctx) }; t.split(" ").forEach(k => pris.add(k)); pris.add("l:" + t.split(" ").pop()); });
      slots.forEach((s, x) => { if (M[x] || mtMidi(s)) return;
        const h = avecHab && (H.keep || []).find(k => k.meal === s && !M.some(m => m && m.hab === k)); if (h && h.items.every(g => !mtNo(g.name, null, ctx, g))) { M[x] = { hab: h, items: h.items.map(g => ({ name: g.name, per: g.per100, perso: 1, g: g.g, base: g.g, min: Math.max(5, Math.round(g.g * 0.5 / 5) * 5), max: Math.round(g.g * 1.6), step: g.g >= 60 ? 10 : 5 })) }; h.items.forEach(g => { const k = mtKey(g.name); if (k) pris.add(k); }); return; }
        const l = range(s, pris, fort); if (!l.length) return; const t = l[Math.min(q % 4, l.length - 1)]; q = Math.floor(q / 4); M[x] = { tpl: t, items: mtItems(t, s, T, ctx) }; pris.add(t); t.split(" ").forEach(k => pris.add(k)); });
      if (slots.some((s, x) => !M[x])) return null;
      const sup = slots.map(() => []); if (avecHab) (H.daily || []).filter(g => !mtNo(g.name, null, ctx, g)).forEach(g => sup[Math.max(0, slots.indexOf(g.meal))].push({ name: g.name, per: g.per100, perso: 1, sup: 1, g: g.g }));
      const fixe = { kcal: 0, p: 0, c: 0, f: 0 }; sup.flat().forEach(g => MT_K.forEach(k => fixe[k] += (+g.per[k] || 0) * g.g / 100));
      M.forEach(m => m.items.forEach(g => { MT_K.forEach(k => { if (g.per[k] == null) g.per = Object.assign({}, g.per, { [k]: 0 }); }); }));
      if (!mtSolve(M.flatMap(m => m.items), T, fixe)) return null;
      const meals = M.map((m, x) => { if (m.rec) { const rm = mtRecMeal(slots[x], m.rec, m.items[0].g / 100); if (sup[x].length) { sup[x].forEach(g => { rm.ingredients.push({ name: g.name, g: g.g, per100: g.per, sup: 1 }); MT_K.forEach(k => rm[k] = mtR1(rm[k] + (+g.per[k] || 0) * g.g / 100)); }); } return rm; }
        const o = mtMeal(slots[x], [...m.items, ...sup[x]], m.hab ? { hab: 1 } : {}); o.name = mtName(o.ingredients); return o; });
      const d = { day: ctx.dayName ? ctx.dayName(i) : "Jour " + (i + 1), meals }; if (T.type) d.type = T.type;
      if (!mtCheck({ days: [d] }, Object.assign({}, ctx, { targets: () => T })).ok) return null;
      return { d, M };
    };
    // d'abord varié, avec les habitudes et une recette ; sinon les repas les plus riches en protéines ; sinon sans les habitudes
    const modes = [[1, 1, 0], [1, 0, 0], [1, 0, 1], [0, 0, 0], [0, 0, 1]]; let r = null;
    for (let m = depart; m < 5 && !r; m++) { const [h, c, fort] = modes[m]; if (m === 0 && !(recs.length && i % 3 === 1) || m > 2 && !(H.keep || []).length && !(H.daily || []).length) continue;
      for (let q = 0; q < (fort ? 576 : 144) && !r; q++) r = essai(h, c, q, fort); if (r) depart = m > 1 ? m : 0; if (faits.length && m === 1) break; }
    // dernier recours : refaire un menu d'un autre jour de la semaine, aux portions de ce jour-ci
    for (let j = 0; j < faits.length && !r; j++) r = essai(0, 0, 0, 0, faits[(i + j) % faits.length]);
    if (!r && faits.length) for (let m = 2; m < 5 && !r; m++) { const [h, c, fort] = modes[m]; for (let q = 0; q < 576 && !r; q++) r = essai(h, c, q, fort); }
    if (!r) return { plan: null, why: vide ? "aliments" : "cible", day: i };
    hier.clear(); r.M.forEach(m => { if (m.rec) { bump("r:" + m.rec.id); recN++; } else if (m.tpl) { bump(m.tpl); const ks = m.tpl.split(" "); bump("t:" + ks[0]); hier.add(ks[0]); ks.slice(1).forEach(k => bump("a:" + k)); } });
    if (r.M.every(m => m.tpl)) faits.push(r.M.map(m => m.tpl));
    days.push(r.d);
  }
  return { plan: { days }, why: null };
}

// ---------- remplacer ----------
const MT_RARE = { tofu: 1, seitan: 1, edamame: 1, dessertsoja: 1, boissonsoja: 1, galetteriz: 1 }; // proposés surtout quand le profil les demande, ou s'ils sont déjà dans les habitudes
const MT_CHANGE = { prot: 1, sec: 1, fec: 1, leg: 1, fruit: 1, lait: 1, boire: 1, pain: 1, gras: 1 }; // groupes où un aliment peut en remplacer un autre
function mtGroup(i, ctx) { // [groupe, clé, fiche] ou null : inconnu, ou poids cuit (jamais échangé contre un poids cru)
  const k = mtKey(i.name), f = mtFoodOf(i, ctx); if (!f || i.sup) return null; if (k) return [MT_FOODS[k][3], k, f];
  if (f.etat !== "cru") return null; const g = { viande: "prot", volaille: "prot", poisson: "prot", feculent: "fec", legume: "leg", fruit: "fruit" }[f.fam]; return g ? [g, null, f] : null;
}
// Remplacer un aliment d'un repas : mêmes protéines (viande, poisson, œufs, laitages) ou mêmes calories (le reste) ; l'écart de calories est
// repris sur le féculent, le pain ou l'huile du même repas. Rend le nouveau repas, ou null.
function mtSwapMeal(m, ii, b, t0, T, ctx) { // t0 : total du jour (mtJour)
  const a = m.ingredients[ii], fa = mtFoodOf(a, ctx).per100, F = MT_FOODS[b], fb = mtFiche(b, ctx); if (!fb) return null; const pb = fb.per100, prot = /^(prot|lait)$/.test(F[3]), u = prot ? "p" : "kcal";
  if (!(pb[u] > 0) || !(fa[u] > 0)) return null; const g = Math.ceil(fa[u] * a.g / pb[u] / F[6] - 1e-6) * F[6]; if (g < F[4] || g > F[5]) return null;
  const n = mtCopy(m), d = { kcal: 0, p: 0, c: 0, f: 0 }, plus = (p, q) => MT_K.forEach(k => d[k] += (+p[k] || 0) * q / 100);
  plus(fa, -a.g); plus(pb, g); n.ingredients[ii] = { name: F[0], g };
  if (Math.abs(d.kcal) > 25) for (const i of n.ingredients) { const G = i !== n.ingredients[ii] && mtGroup(i, ctx); if (!G || !G[1] || !/^(fec|pain|huile|avoine)$/.test(G[0])) continue; const X = MT_FOODS[G[1]], per = G[2].per100, q = Math.max(X[4], Math.min(X[5], i.g + Math.round(-d.kcal / per.kcal * 100 / X[6]) * X[6])) - i.g; if (q) { plus(per, q); i.g += q; } if (Math.abs(d.kcal) <= 25) break; }
  MT_K.forEach(k => n[k] = m[k] == null ? null : mtR1((+m[k] || 0) + d[k])); if (n.c < 0 || n.f < 0) return null;
  const p1 = t0.p - m.p + n.p, k1 = t0.kcal - m.kcal + n.kcal;
  if (p1 < Math.min(T.p, t0.p) - 0.001 || Math.abs(k1 - T.kcal) > Math.max(T.kcal * MT_TOL, Math.abs(t0.kcal - T.kcal))) return null; // jamais moins bien que l'objectif, ni que le plan de départ s'il en était déjà loin
  n.name = mtName(n.ingredients); delete n.steps; delete n.photo_en; delete n.prep_min; n.chg = 1; return n;
}
// Fait entrer le plan dans le budget (budget = pour tout le plan). Le plan reçu n'est jamais modifié.
// Rend { plan, changes:[{di,mi,day,meal,from,to,save,pairs}], cost:{before,after}, reached, unknown }.
// Recettes de la personne, habitudes gardées et repas passés ne sont pas touchés. Une seule substitution par aliment.
function mtSwap(plan, budget, ctx) {
  ctx = mtMemo(ctx);
  const P = mtCopy(plan), C0 = mtCost(P, ctx), changes = [], pris = new Set(), fin = c => ({ plan: P, changes, cost: { before: C0.cost, after: c }, reached: c <= budget + 0.005, unknown: C0.unknown });
  let c = C0.cost; const seuil = Math.max(0.01, C0.cost * 0.005), maxi0 = Math.max(3, Math.ceil(P.days.length * 0.6)); let maxi = maxi0; // d'abord en gardant de la variété, puis moins s'il le faut pour le budget
  const cles = Object.keys(MT_FOODS).filter(k => MT_CHANGE[MT_FOODS[k][3]] && mtFiche(k, ctx) && !mtNo(MT_FOODS[k][0], mtFiche(k, ctx), ctx));
  while (c > budget + 0.005 && changes.length < 200) {
    const T0 = mtTotals(P, ctx), buy = new Map(); T0.forEach((g, n) => buy.set(n, mtBuy(n, g, ctx) || 0));
    const nb = {}; P.days.forEach(d => d.meals.forEach(m => m.ingredients.forEach(i => { const k = mtKey(i.name); if (k) nb[k] = (nb[k] || 0) + 1; })));
    let best = null;
    P.days.forEach((d, di) => { const T = ctx.targets(di), t0 = mtJour(d, di, ctx); d.meals.forEach((m, mi) => {
      if (m.other || m.rid || m.hab || m.kcal == null || m.p == null || (ctx.skip && ctx.skip(di, mi))) return; const midi = mtMidi(m.meal);
      m.ingredients.forEach((a, ii) => {
        if (pris.has(di + "," + mi + "," + ii) || !(a.g > 0)) return; const G = mtGroup(a, ctx); if (!G || !MT_CHANGE[G[0]] || (G[0] === "prot" && !midi) || mtBuy(a.name, T0.get(a.name) || 0, ctx) == null || !(buy.get(a.name) > 0)) return;
        cles.forEach(b => { const F = MT_FOODS[b]; if (F[3] !== G[0] || F[0] === a.name || (nb[b] || 0) >= maxi * (F[3] === "fec" ? 2 : 1) || mtBuy(F[0], 1e6, ctx) == null) return;
          if (d.meals.some(x => !x.other && x.ingredients.some(i => i.name === F[0] && (F[3] === "prot" || x === m)))) return; // pas deux fois la même viande dans la journée
          const n = mtSwapMeal(m, ii, b, t0, T, ctx); if (!n) return;
          const dg = new Map(); m.ingredients.forEach(i => dg.set(i.name, (dg.get(i.name) || 0) - i.g)); n.ingredients.forEach(i => dg.set(i.name, (dg.get(i.name) || 0) + i.g));
          let save = 0; dg.forEach((g, nom) => { if (g) save += (buy.get(nom) || 0) - (mtBuy(nom, (T0.get(nom) || 0) + g, ctx) || 0); }); if (save < seuil) return;
          const assez = c - save <= budget + 0.005; // si un seul remplacement suffit, on prend le plus petit qui suffit ; sinon le plus rentable
          if (!best || (assez && !best.assez) || (assez === best.assez && (assez ? save < best.save : save > best.save))) best = { di, mi, ii, n, save, assez, a: a.name, b: F[0], day: d.day, meal: m.meal }; });
      }); }); });
    if (!best) { if (maxi === maxi0) { maxi = maxi0 * 2; continue; } break; }
    P.days[best.di].meals[best.mi] = best.n; pris.add(best.di + "," + best.mi + "," + best.ii); const c2 = mtCost(P, ctx).cost;
    changes.push({ di: best.di, mi: best.mi, day: best.day, meal: best.meal, from: mtShort(best.a), to: mtShort(best.b), save: c - c2, pairs: [{ from: best.a, to: best.b }] }); c = c2;
  }
  return fin(c);
}
// Idées pour remplacer un repas entier : chacune garde la journée dans l'objectif. [{ meal, cost (différence), chez (déjà à la maison) }]
// Journée déjà loin de l'objectif (repas retiré) et aucune idée ne la rattrape : idées qui ne la font pas baisser, et .manque = { p, kcal }.
function mtOptions(plan, di, mi, ctx) {
  ctx = mtMemo(ctx);
  const d = plan.days[di], m = d && d.meals[mi]; if (!m) return []; const T0 = ctx.targets(di), midi = mtMidi(m.meal), s = midi ? "Repas" : /petit/i.test(m.meal) ? "Petit-déj" : "Collation";
  const reste = mtJour(d, di, ctx, mi), autres = new Set(d.meals.filter((x, i) => i !== mi && !x.other).flatMap(x => x.ingredients.map(i => mtKey(i.name))).filter(k => k && MT_FOODS[k][3] === "prot")), c0 = mtCost(plan, ctx).cost;
  const sup = m.ingredients.filter(i => i.sup).map(i => ({ name: i.name, per: i.per100, perso: 1, sup: 1, g: i.g })), avec = mtCopy(reste); sup.forEach(g => MT_K.forEach(k => avec[k] += (+g.per[k] || 0) * g.g / 100));
  const cherche = T => { const out = [], voir = (items, fixe, faire) => { if (!mtSolve(items, T, fixe)) return; const x = faire(items); if (mtNorm(x.name) === mtNorm(m.name)) return; const Q = mtReplace(plan, di, mi, x);
      if ([...x.ingredients].some(i => mtNo(i.name, mtFoodOf(i, ctx), ctx, i))) return; const t = mtJour(Q.days[di], di, ctx); if (t.p < T.p - 0.05 || Math.abs(t.kcal - T.kcal) > T.kcal * MT_TOL + 0.5) return;
      out.push({ meal: x, cost: mtCost(Q, ctx).cost - c0, chez: x.ingredients.filter(i => ctx.have && ctx.have(i.name) > 0).length / x.ingredients.length }); };
    if (midi) (ctx.recipes || []).filter(r => mtRecOk(r, Object.assign({}, T0, { kcal: T0.kcal * 1.2 }), ctx)).forEach(r => voir([mtRecItem(r)], reste, it => mtRecMeal(m.meal, r, it[0].g / 100)));
    MT_REPAS[s].forEach(t => { if (t.split(" ").some(k => autres.has(k))) return; const it = mtItems(t, s, T0, ctx); if (it) voir(it, avec, x => { const o = mtMeal(m.meal, [...x, ...sup], {}); o.name = mtName(o.ingredients); return o; }); });
    return out.sort((a, b) => (b.meal.rid ? 1 : 0) - (a.meal.rid ? 1 : 0) || b.chez - a.chez || a.cost - b.cost); };
  let out = cherche(T0); if (out.length || m.other) return out; const t0 = mtJour(d, di, ctx), T1 = mtPasPire(t0, T0); if (T1.p >= T0.p && T1.kcal === T0.kcal) return out;
  out = cherche(T1); out.manque = { p: Math.max(0, T0.p - t0.p), kcal: T0.kcal - t0.kcal }; return out;
}
// Mettre une recette précise à la place d'un repas : la portion (1 à 2, par demie) qui tient les objectifs du jour, comme pour « Remplacer ».
// Rend { meal, por, ok, inconnu, t (total du jour), T, dp (protéines en moins que l'objectif), dk (calories en plus ou en moins, 0 si dans le jour) }.
function mtMettre(plan, di, mi, r, ctx) {
  const d = plan.days[di], m = d.meals[mi], T = ctx.targets(di), reste = mtJour(d, di, ctx, mi), t0 = mtJour(d, di, ctx), inconnu = r.per.kcal == null || r.per.p == null, it = mtRecItem(r);
  let ok = false, por = 1; if (!inconnu) { ok = mtSolve([it], T, reste); if (!ok) { const T1 = mtPasPire(t0, T); it.g = 100; ok = !m.other && (T1.p < T.p || T1.kcal !== T.kcal) && mtSolve([it], T1, reste); } por = it.g / 100;
    if (!ok) { let b = 1e9; [1, 1.5, 2].forEach(q => { const p = Math.max(0, T.p - reste.p - r.per.p * q) / Math.max(T.p, 1), k = Math.max(0, Math.abs(reste.kcal + r.per.kcal * q - T.kcal) / T.kcal - MT_TOL), v = 2 * p + 3 * k; if (v < b - 1e-9) { b = v; por = q; } }); } }
  const meal = mtRecMeal(m.meal, r, por), t = {}; MT_K.forEach(k => t[k] = reste[k] + (+meal[k] || 0)); const e = t.kcal - T.kcal;
  const dp = Math.max(0, T.p - t.p), dk = Math.abs(e) > T.kcal * MT_TOL ? e : 0; return { meal, por, ok: ok || (!inconnu && dp < 0.05 && !dk), inconnu, t, T, dp, dk };
}
function mtReplace(plan, di, mi, meal) { const P = mtCopy(plan), m = P.days[di].meals[mi]; P.days[di].meals[mi] = Object.assign(mtCopy(meal), { meal: m.meal, chg: 1 }); return P; }
