// Test du moteur « Ma semaine » (dev/src/moteur.js) sous node, sans navigateur : cd dev && node testmoteur.mjs
// Vraie base d'aliments (aliments/fr.json, us.json, FOODS_BASE), vrais mots du profil nutrition (profilnut.js), prix d'exemple.
// Les calculs sont refaits ici, sans passer par le moteur, pour vérifier ce qu'il rend.
import fs from "node:fs"; import vm from "node:vm"; import { fileURLToPath } from "node:url"; import path from "node:path";
const D = path.dirname(fileURLToPath(import.meta.url)), R = f => fs.readFileSync(path.join(D, f), "utf8");
let ok = 0, ko = 0; const T = (nom, v, plus) => { if (v) ok++; else { ko++; console.log("  RATÉ : " + nom + (plus === undefined ? "" : " → " + JSON.stringify(plus).slice(0, 400))); } };

// ---- le code de l'app, sans l'app ----
const box = { console, Math, JSON, Object, Array, Set, Map, Date, String, Number, RegExp }; vm.createContext(box);
vm.runInContext(R("src/data.js").match(/const FOODS_BASE = [\s\S]*?\n\]\.map\([^\n]*\n/)[0].replace("const ", "var "), box);
const pn = R("src/profilnut.js"), fn = n => pn.match(new RegExp("function " + n + "\\([\\s\\S]*?\\n\\}"))[0];
vm.runInContext(fn("PN") + "\n" + pn.match(/function pnNorm\([\s\S]*?\nfunction pnHit\([\s\S]*?\n\}/)[0], box); // de pnNorm à pnHit, avec ce qu'il y a entre les deux
vm.runInContext(R("src/moteur.js") + "\n;var MT = { mtSwap, mtHabits, mtBuild, mtDiff, mtCheck, mtCost, mtReplace, mtOptions, mtJour, mtMettre, MT_FOODS, MT_TOL, mtResolve };", box);
const { MT, PN, pnNorm, pnHit, FOODS_BASE } = box;

const base = pays => { const d = JSON.parse(R(`aliments/${pays}.json`)), ix = {}; d.champs.forEach((k, i) => ix[k] = i); const m = new Map();
  d.aliments.forEach(r => { const per100 = {}; ["kcal", "p", "c", "f", "fib", "sugar", "satfat", "salt"].forEach(k => { if (r[ix[k]] != null) per100[k] = r[ix[k]]; }); m.set(r[ix.id], { id: r[ix.id], name: r[ix.nom], per100, etat: r[ix.etat] || "", fam: r[ix.famille] || "" }); }); return m; };
const BASES = { fr: base("fr"), us: base("us"), aucune: new Map() };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// prix d'exemple par kilo (chiffres de test, pas des prix de l'app)
const PX = { poulet: 11, cuisse: 8, dinde: 12, boeuf: 14, porc: 11, oeuf: 4.5, thon: 13, saumon: 24, sardine: 10, cabillaud: 19, tofu: 9, edamame: 7, seitan: 16, lentille: 4, corail: 4.5, poischiche: 3, haricotrouge: 3, riz: 2.2, pates: 1.6, semoule: 1.9, boulgour: 3, quinoa: 8, pdt: 1.5, patate: 2.6, brocoli: 3.5, haricotvert: 4, courgette: 2.6, carotte: 1.5, epinard: 5, tomate: 3, champignon: 6, poivron: 4, salade: 5, banane: 1.9, pomme: 2.5, orange: 2.4, skyr: 5, fromageblanc: 3, yaourt: 2.2, lait: 1.1, dessertsoja: 3.5, boissonsoja: 1.9, avoine: 2.5, paincomplet: 4, galetteriz: 9, huile: 9, amande: 15, noix: 17, cacahuete: 8, avocat: 7, emmental: 9, jambon: 15, tournesol: 8 };
const lab = k => MT.MT_FOODS[k][0], keyOf = n => Object.keys(MT.MT_FOODS).find(k => lab(k) === n);
// qui contient quoi, écrit à la main ici (pas repris du moteur) : sert de contre-vérification
const CONT = { viande: ["poulet", "cuisse", "dinde", "boeuf", "porc", "jambon"], porc: ["porc", "jambon"], poisson: ["thon", "saumon", "sardine", "cabillaud"], oeufs: ["oeuf"], laitiers: ["skyr", "fromageblanc", "yaourt", "lait", "emmental"],
  gluten: ["pates", "semoule", "boulgour", "seitan", "avoine", "paincomplet"], arachides: ["cacahuete"], soja: ["tofu", "edamame", "dessertsoja", "boissonsoja"], coque: ["amande", "noix"] };
const REG = { tout: [], vege: ["viande", "poisson", "mer"], vegan: ["viande", "poisson", "mer", "oeufs", "laitiers", "miel"], pesco: ["viande"], halal: ["porc", "alcool"] };
const interdits = p => new Set([...REG[p.diet], ...(p.al || []).map(a => a === "lait" ? "laitiers" : a), ...(p.avoid || [])].flatMap(g => CONT[g] || []));

function contexte(o = {}) {
  const B = BASES[o.pays || "fr"], P = PN(), px = o.px || PX, sans = new Set(o.sansPrix || []);
  const av = new Set([...(P.dietAvoid[o.diet || "tout"] || []), ...(o.avoid || [])]), al = new Set(o.al || []);
  return {
    days: o.days || 7, meals: o.meals || 4, dayName: i => ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"][i % 7],
    targets: i => o.cible ? (typeof o.cible === "function" ? o.cible(i) : o.cible) : { kcal: 2450, p: 160, c: 270, f: 75, type: "repos" },
    byId: id => B.get(id) || null, byName: n => FOODS_BASE.find(f => f.name === n) || (o.perso || []).find(f => f.name === n) || null,
    no: (...noms) => { const n = pnNorm(noms.join(" ")); const a = P.allergens.find(x => al.has(x.id) && pnHit(n, x.w, x.x)); if (a) return a.l; const g = P.avoid.find(x => av.has(x.id) && pnHit(n, x.w, x.x)); return g ? g.l : null; },
    price: n => { const k = keyOf(n); return k && px[k] && !sans.has(k) ? { price: px[k], per: "kg" } : (o.prix || {})[n] || null; },
    have: n => (o.frigo || {})[n] || 0, recipes: o.recipes || [], habits: o.habits || null
  };
}
const somme = d => d.meals.reduce((t, m) => ({ kcal: t.kcal + m.kcal, p: t.p + m.p }), { kcal: 0, p: 0 });
// refait les valeurs d'un repas à partir de la base et des grammes
const recalc = (m, ctx) => m.ingredients.reduce((t, i) => { const f = MT.mtResolve(i.name, ctx); if (!f) return t; for (const k of ["kcal", "p", "c", "f"]) t[k] += (f.per100[k] || 0) * i.g / 100; return t; }, { kcal: 0, p: 0, c: 0, f: 0 });
const coutMain = (plan, ctx) => { const tot = {}; plan.days.forEach(d => d.meals.forEach(m => m.ingredients.forEach(i => tot[i.name] = (tot[i.name] || 0) + i.g))); let c = 0; Object.entries(tot).forEach(([n, g]) => { const p = ctx.price(n); if (p) c += Math.max(0, g - ctx.have(n)) * p.price / 1000; }); return c; };

console.log("1. La liste d'aliments du moteur vient de notre base");
for (const [k, f] of Object.entries(MT.MT_FOODS)) {
  T(k + " : au moins une fiche de nos bases", f[1].length > 0);
  f[1].forEach(id => T(k + " : le code " + id + " existe", BASES.fr.has(id) || BASES.us.has(id)));
  if (f[2]) T(k + " : la fiche de secours existe", FOODS_BASE.some(x => x.name === f[2]), f[2]);
  T(k + " : pas une fiche « cuit » sans le dire", f[1].every(id => { const x = BASES.fr.get(id) || BASES.us.get(id); return x.etat !== "cuit" || /boîte/.test(f[0]); }), f);
}
{ const P = PN(); // les mots du profil reconnaissent bien chaque aliment du moteur (sinon une allergie passerait)
  for (const [g, ks] of Object.entries(CONT)) for (const k of ks) { const x = P.avoid.find(a => a.id === g) || P.allergens.find(a => a.id === g); T(`« ${lab(k)} » reconnu comme ${g}`, pnHit(pnNorm(lab(k)), x.w, x.x)); }
  for (const [g, ks] of Object.entries(CONT)) { const x = P.avoid.find(a => a.id === g) || P.allergens.find(a => a.id === g); for (const k of Object.keys(MT.MT_FOODS)) if (!ks.includes(k) && pnHit(pnNorm(lab(k)), x.w, x.x)) T(`« ${lab(k)} » pas pris pour ${g}`, false); }
}

console.log("2. Construire une semaine");
{ const c = contexte(), r = MT.mtBuild(c), P = r.plan; T("un plan est rendu", !!P, r); 
  T("7 jours de 4 repas", P.days.length === 7 && P.days.every(d => d.meals.length === 4));
  T("noms des jours et des repas", P.days[0].day === "Lundi" && P.days[0].meals.map(m => m.meal).join() === "Petit-déj,Déjeuner,Collation,Dîner", P.days[0].meals.map(m => m.meal));
  T("format du plan d'aujourd'hui", P.days.every(d => d.meals.every(m => m.name && m.ingredients.length && m.ingredients.every(i => i.name && i.g > 0) && ["kcal", "p", "c", "f"].every(k => typeof m[k] === "number"))));
  T("valeurs = la base × les grammes", P.days.every(d => d.meals.every(m => { const v = recalc(m, c); return Math.abs(v.kcal - m.kcal) < 1 && Math.abs(v.p - m.p) < 0.1 && Math.abs(v.c - m.c) < 0.1 && Math.abs(v.f - m.f) < 0.1; })));
  T("pas deux fois la même viande ou le même poisson dans la journée", P.days.every(d => { const l = d.meals.flatMap(m => m.ingredients.map(i => keyOf(i.name))).filter(k => MT.MT_FOODS[k][3] === "prot"); return new Set(l).size === l.length; }));
  T("au moins 7 repas principaux différents sur 14", new Set(P.days.flatMap(d => [d.meals[1].name, d.meals[3].name])).size >= 7);
  T("des légumes midi et soir", P.days.every(d => [d.meals[1], d.meals[3]].every(m => m.ingredients.some(i => MT.MT_FOODS[keyOf(i.name)][3] === "leg"))));
  T("deux appels donnent le même plan", JSON.stringify(MT.mtBuild(contexte()).plan) === JSON.stringify(P));
  const v = MT.mtCheck(P, c); T("mtCheck est d'accord", v.ok && v.days.length === 7 && !v.bad.length, v); }
{ const c = contexte({ cible: i => i % 2 ? { kcal: 2450, p: 160, c: 240, f: 90, type: "repos" } : { kcal: 2750, p: 160, c: 340, f: 80, type: "muscu" } }), P = MT.mtBuild(c).plan;
  const g = P.days.map(d => d.meals.reduce((t, m) => t + m.c, 0)); T("plus de glucides les jours de séance", Math.min(...g.filter((x, i) => i % 2 === 0)) > Math.max(...g.filter((x, i) => i % 2)), g); }
{ const r = MT.mtBuild(contexte({ cible: { kcal: 1200, p: 260, c: 20, f: 20 }, diet: "vegan" })); T("impossible : aucun plan inventé, et la raison est donnée", r.plan === null && r.why === "cible", r); }
{ const P = MT.mtBuild(contexte({ meals: 3 })).plan, Q = MT.mtBuild(contexte({ meals: 5, days: 3 })).plan; T("3 repas par jour", P.days.every(d => d.meals.length === 3)); T("5 repas par jour, 3 jours", Q.days.length === 3 && Q.days.every(d => d.meals.length === 5)); }
{ const rec = { kind: "perso", id: "r1", name: "Curry maison", portions: 2, ings: [{ name: "Blanc de poulet", g: 300 }, { name: "Riz blanc", g: 160 }], per: { kcal: 520, p: 41, c: 63, f: 9 } };
  const P = MT.mtBuild(contexte({ recipes: [rec] })).plan, l = P.days.flatMap(d => d.meals).filter(m => m.rid === "r1");
  T("une recette de la personne entre dans la semaine", l.length >= 1 && l.length <= 2, l.length); T("avec ses grammes pour une portion", l.every(m => m.ingredients[0].g === 150 * (m.por || 1) && Math.abs(m.kcal - 520 * (m.por || 1)) < 1), l[0]);
  const Q = MT.mtBuild(contexte({ recipes: [rec], diet: "vege" })).plan; T("mais pas une recette que le profil interdit", !Q.days.flatMap(d => d.meals).some(m => m.rid));
  const Z = MT.mtBuild(contexte({ recipes: [Object.assign({}, rec, { per: { kcal: 0, p: 0, c: 0, f: 0 } })] })).plan; T("ni une recette sans valeurs connues", !Z.days.flatMap(d => d.meals).some(m => m.rid)); }
{ const P = MT.mtBuild(contexte({ pays: "us" })).plan; T("avec la base américaine", !!P); const Q = MT.mtBuild(contexte({ pays: "aucune" })).plan; T("base pas encore chargée : les 86 aliments de l'app suffisent", !!Q); }

console.log("3. Les habitudes");
const jour = (i, l) => ({ day: "2026-12-" + String(i + 1).padStart(2, "0"), entries: l.map(([meal, name, g, kcal, p]) => ({ meal, name, g, per100: { kcal, p, c: 10, f: 1 }, n: { kcal: kcal * g / 100, p: p * g / 100 } })) });
const FAMS = [{ id: "poisson", l: "Poisson", t: n => /thon|saumon/i.test(n) }, { id: "viande", l: "Toute viande", t: n => /poulet/i.test(n) }];
const PDJ = [["Petit-déj", "Flocons d'avoine", 80, 369, 11.4], ["Petit-déj", "Skyr", 200, 60, 10.5], ["Petit-déj", "Banane", 120, 88, 1]], MIDI = [["Déjeuner", "Blanc de poulet", 150, 110, 23], ["Déjeuner", "Riz", 80, 350, 7]];
{ const J = Array.from({ length: 28 }, (_, i) => jour(i, [...(i < 22 ? PDJ : [["Petit-déj", "Croissant", 60, 410, 8]]), ...(i % 3 ? MIDI : [["Déjeuner", "Pâtes " + i, 100, 355, 12]]), ["Collation", "Café au lait", 200, 30, 2]]));
  const H = MT.mtHabits(J, { families: FAMS }); T("28 jours notés", H.noted === 28 && H.of === 28, H);
  const m = H.keep.find(k => k.meal === "Petit-déj"); T("petit-déj gardé : les 3 aliments, 22 fois sur 28", m && m.items.map(i => i.name).sort().join() === "Banane,Flocons d'avoine,Skyr" && m.n === 22 && m.of === 28, H.keep);
  T("avec la quantité habituelle", m && m.items.find(i => i.name === "Skyr").g === 200); T("le café au lait est compté, pas gardé comme repas", H.daily.some(x => x.name === "Café au lait" && x.n === 28) && !H.keep.some(k => k.items.some(i => i.name === "Café au lait")), H.daily);
  T("poisson : jamais, et c'est dit", H.enough && H.never.length === 1 && H.never[0].id === "poisson", H.never);
  const c = contexte({ habits: H, perso: PDJ.map(x => ({ name: x[1], per100: { kcal: x[3], p: x[4], c: 10, f: 1 } })) }), P = MT.mtBuild(c).plan;
  T("la semaine garde le petit-déj habituel", P && P.days.filter(d => d.meals[0].ingredients.some(i => i.name === "Skyr") && d.meals[0].ingredients.some(i => i.name === "Flocons d'avoine")).length >= 5, P && P.days[0].meals[0]);
  T("le café au lait est compté dans la journée", P && P.days.every(d => d.meals.some(x => x.ingredients.some(i => i.name === "Café au lait")))); 
  const s = MT.mtSwap(P, 5, c); T("le budget ne touche pas aux habitudes gardées", s.plan.days.every((d, i) => JSON.stringify(d.meals[0]) === JSON.stringify(P.days[i].meals[0]) || !P.days[i].meals[0].hab)); }
{ const J = Array.from({ length: 28 }, (_, i) => jour(i, i < 12 ? [...PDJ, ...MIDI] : [])); const H = MT.mtHabits(J, { families: FAMS }); T("12 jours notés : on ne conclut pas « jamais »", !H.enough && !H.never.length && H.noted === 12, H); T("mais les habitudes vues restent proposées", H.keep.some(k => k.n === 12 && k.of === 12)); }
{ const J = Array.from({ length: 28 }, (_, i) => jour(i, [["Petit-déj", "Banane", 185, 90, 1], ["Petit-déj", "Pain n" + i, 150, 270, 9], ["Petit-déj", "Fromage n" + i, 60, 350, 22], ...MIDI])); const H = MT.mtHabits(J, { families: FAMS });
  T("une banane dans un petit-déj qui change : gardée en plus, pas comme repas entier", !H.keep.some(k => k.meal === "Petit-déj") && H.daily.some(d => d.name === "Banane"), H); }
{ const H = MT.mtHabits([], { families: FAMS }); T("journal vide : rien n'est inventé", H.noted === 0 && !H.keep.length && !H.daily.length && !H.never.length); }
{ const J = Array.from({ length: 28 }, (_, i) => jour(i, [["", "Pâtes " + i, 100, 355, 12]])); T("28 jours avec un seul aliment noté : trop peu pour dire « jamais »", !MT.mtHabits(J, { families: FAMS }).enough); }

console.log("4. Remplacer pour tenir le budget");
{ const c = contexte({ cible: { kcal: 2450, p: 150, c: 270, f: 80 } }), P = MT.mtBuild(c).plan, C0 = MT.mtCost(P, c);
  T("coût = grammes × prix, frigo déduit", Math.abs(C0.cost - coutMain(P, c)) < 0.01 && !C0.unknown.length, C0);
  const s = MT.mtSwap(P, C0.cost * 0.8, c); T("budget 20 % plus bas : tenu", s.reached && s.cost.after <= C0.cost * 0.8 + 0.01, s.cost);
  T("le plan de départ n'est pas modifié", Math.abs(MT.mtCost(P, c).cost - C0.cost) < 1e-9); T("chaque remplacement a une économie", s.changes.length > 0 && s.changes.every(x => x.save > 0 && x.from && x.to && x.day), s.changes);
  T("la somme des économies = la différence", Math.abs(s.changes.reduce((t, x) => t + x.save, 0) - (s.cost.before - s.cost.after)) < 0.02, s.cost);
  const z = MT.mtSwap(P, 1, c); T("budget impossible : le moteur s'arrête au mieux et le dit", !z.reached && z.cost.after < C0.cost && MT.mtCheck(z.plan, c).ok, z.cost);
  const e = MT.mtSwap(P, C0.cost + 5, c); T("budget déjà tenu : rien ne change", e.reached && !e.changes.length && JSON.stringify(e.plan) === JSON.stringify(P));
  const d = MT.mtDiff(P, s.plan); T("mtDiff : mêmes repas changés", d.meals.length === new Set(s.changes.map(x => x.di + "," + x.mi)).size && d.meals.every(x => x.from && x.to), d.meals.length); T("mtDiff : aliments en plus et en moins", d.more.length > 0 && d.less.length > 0); T("mtDiff : rien si rien", !MT.mtDiff(P, P).meals.length && !MT.mtDiff(P, P).more.length); }
{ const mk = ing => ({ days: [{ day: "Lundi", meals: [{ meal: "Déjeuner", name: "Plat", kcal: 800, p: 50, c: 60, f: 20, ingredients: ing }] }] });
  const c = contexte({ cible: { kcal: 800, p: 40, c: 60, f: 20 }, sansPrix: ["saumon"] });
  const s = MT.mtSwap(mk([{ name: lab("saumon"), g: 150 }, { name: lab("riz"), g: 80 }]), 0.1, c); T("prix inconnu : l'aliment n'est pas remplacé", s.plan.days[0].meals[0].ingredients.some(i => i.name === lab("saumon"))); T("et le total le signale", s.unknown.includes(lab("saumon")), s.unknown);
  const s2 = MT.mtSwap(mk([{ name: "Rutabaga de ma tante", g: 150 }]), 0.1, contexte({ cible: { kcal: 800, p: 40 }, prix: { "Rutabaga de ma tante": { price: 30, per: "kg" } } })); T("aliment inconnu : jamais remplacé", !s2.changes.length);
  const cuit = { name: "Blanc de poulet (cuit)", g: 150 }, s3 = MT.mtSwap(mk([cuit]), 0.1, contexte({ cible: { kcal: 800, p: 40 }, prix: { "Blanc de poulet (cuit)": { price: 20, per: "kg" } } })); T("poids cuit : pas échangé contre un poids cru", !s3.changes.length, s3.changes);
  const cher = contexte({ cible: { kcal: 800, p: 40, c: 60, f: 20 }, frigo: { [lab("saumon")]: 500 } }), s4 = MT.mtSwap(mk([{ name: lab("saumon"), g: 150 }]), 0.1, cher); T("déjà au frigo : gratuit, donc pas remplacé", !s4.changes.length && s4.cost.before === 0, s4.cost); }
{ const c = contexte(), P = MT.mtBuild(c).plan, L = MT.mtOptions(P, 0, 1, c); T("remplacer un repas : au moins 3 idées qui tiennent la journée", L.length >= 3 && L.every(o => o.meal.name !== P.days[0].meals[1].name), L.length);
  const Q = MT.mtReplace(P, 0, 1, L[0].meal); T("le remplacement ne touche que ce repas", MT.mtDiff(P, Q).meals.length === 1 && MT.mtCheck(Q, c).ok); T("sans modifier le plan de départ", P.days[0].meals[1].name !== Q.days[0].meals[1].name); }

console.log("5. Vérification d'un plan");
{ const mk = (kcal, p, ing) => ({ days: [{ day: "Lundi", meals: [{ meal: "Déjeuner", name: "x", kcal, p, c: 0, f: 0, ingredients: ing || [] }] }] }), c = contexte({ cible: { kcal: 2000, p: 120 }, al: ["poisson"] });
  T("trop peu de protéines vu", !MT.mtCheck(mk(2000, 119), c).ok); T("calories hors du jour vues", !MT.mtCheck(mk(2200, 130), c).ok && !MT.mtCheck(mk(1800, 130), c).ok); T("juste bien accepté", MT.mtCheck(mk(2050, 120), c).ok);
  const v = MT.mtCheck(mk(2000, 130, [{ name: "Saumon", g: 100 }, { name: "Chose", g: 50 }]), c); T("aliment interdit nommé", !v.ok && v.bad[0].name === "Saumon" && v.bad[0].why === "Poisson", v.bad); T("aliment inconnu signalé", v.unknown.includes("Chose")); }

const NB = +process.argv[2] || 400; console.log(`6. ${NB} semaines au hasard (graine fixe)`);
{ const r = rng(20261225), pick = a => a[Math.floor(r() * a.length)]; let lent = [0], nul = 0, nulOmni = 0, chg = 0, imp = 0, err = {}; const t0 = Date.now(); const E = (k, x) => { (err[k] = err[k] || []).push(x); };
  for (let n = 0; n < NB; n++) {
    const poids = 48 + r() * 60, kcal = Math.round(poids * (24 + r() * 16)), p = Math.min(Math.round(poids * (1.2 + r() * 1)), Math.round(kcal * 0.35 / 4)), f = Math.round(kcal * (0.22 + r() * 0.13) / 9), ch = Math.round((kcal - 4 * p - 9 * f) / 4);
    const o = { diet: pick(["tout", "tout", "tout", "vege", "vegan", "pesco", "halal"]), al: r() < 0.4 ? [pick(["gluten", "lait", "arachides", "oeufs", "poisson", "soja", "coque"])] : [], avoid: r() < 0.3 ? [pick(["porc", "boeuf", "volaille", "poisson", "champignons"])] : [], meals: pick([3, 4, 4, 5]), days: pick([3, 5, 7, 14]), pays: pick(["fr", "fr", "fr", "us"]),
      cible: i => i % 2 && n % 2 ? { kcal, p, c: ch, f } : { kcal: kcal + 250 * (n % 2), p, c: ch + 62 * (n % 2), f }, px: Object.fromEntries(Object.entries(PX).map(([k, v]) => [k, v * (0.5 + r())])), sansPrix: Object.keys(PX).filter(() => r() < 0.15), frigo: r() < 0.5 ? { [lab("riz")]: 500, [lab("poulet")]: 300 } : {} };
    const c = contexte(o), t1 = Date.now(), b = MT.mtBuild(c), t2 = Date.now(); if (t2 - t1 > lent[0]) lent = [t2 - t1, o.diet, o.al, kcal, p, o.days, !!b.plan]; if (!b.plan) { nul++; if (o.diet === "tout" && !o.al.length) nulOmni++; if (process.argv[3]) console.log("   sans semaine", o.diet, o.al, o.avoid, kcal, p, ch, f, o.meals, o.pays, b.day); continue; }
    const budget = 5 + r() * 120, s = MT.mtSwap(b.plan, budget, c), non = interdits(o);
    const cas = `n°${n} ${o.diet} ${o.al} ${o.avoid} ${kcal} kcal ${p} g ${o.meals} repas ${budget.toFixed(0)}`;
    for (const [qui, P] of [["construit", b.plan], ["remplacé", s.plan]]) P.days.forEach((d, i) => { const t = somme(d), X = c.targets(i); if (t.p < X.p - 0.05) E("protéines " + qui, cas + " " + t.p); if (Math.abs(t.kcal - X.kcal) > X.kcal * MT.MT_TOL + 0.5) E("calories " + qui, cas + " " + t.kcal);
      d.meals.forEach(m => m.ingredients.forEach(g => { const k = keyOf(g.name); if (!k) E("aliment hors liste", g.name); if (non.has(k)) E("interdit", cas + " " + g.name); if (!(g.g > 0) || g.g > MT.MT_FOODS[k][5] * 1.4) E("quantité folle", cas + " " + g.name + " " + g.g); }));
      d.meals.forEach(m => { const v = recalc(m, c); if (Math.abs(v.kcal - m.kcal) > 1 || Math.abs(v.p - m.p) > 0.15) E("valeurs du repas", cas + " " + m.name + " " + v.kcal + "/" + m.kcal); }); });
    const c0 = coutMain(b.plan, c), c1 = coutMain(s.plan, c); if (Math.abs(c1 - s.cost.after) > 0.02 || Math.abs(c0 - s.cost.before) > 0.02) E("coût", cas);
    if (s.reached !== (s.cost.after <= budget + 0.005)) E("dit atteint à tort", cas); if (!s.reached) imp++;
    if (s.changes.some(x => !(x.save > 0))) E("sans économie", cas); if (c1 > c0 + 0.001) E("plus cher", cas); chg += s.changes.length;
    s.changes.forEach(x => { x.pairs.forEach(q => { [q.from, q.to].forEach(nm => { if (!c.price(nm)) E("prix inconnu utilisé", cas + " " + nm); }); }); });
  }
  for (const k of ["protéines construit", "calories construit", "protéines remplacé", "calories remplacé", "aliment hors liste", "interdit", "quantité folle", "valeurs du repas", "coût", "dit atteint à tort", "sans économie", "plus cher", "prix inconnu utilisé"]) T("aucun cas : " + k, !err[k], err[k] && [err[k].length, err[k][0]]);
  T("personne qui mange de tout : toujours une semaine", nulOmni === 0, nulOmni); T("peu de cas sans semaine (moins de 8 %)", nul < NB * 0.08, nul); T("il y a vraiment eu des remplacements", chg > NB, chg);
  console.log(`   ${NB - nul} semaines, ${nul} sans solution (dit), ${chg} remplacements, ${imp} budgets hors d'atteinte (dits), ${Date.now() - t0} ms, la plus lente ${lent}`); }

console.log("7. Repas retiré, vraies consommations, étiquettes, pièces, recette mise à la main");
{
  const c = contexte({ days: 2 }), P = MT.mtBuild(c).plan, Q = JSON.parse(JSON.stringify(P)); Q.days[0].meals[1].other = 1; const somme = (d, f) => d.meals.filter(f || (() => true)).reduce((t, m) => t + m.p, 0);
  T("un repas retiré ne compte plus", Math.abs(MT.mtJour(Q.days[0], 0, c).p - (somme(P.days[0]) - P.days[0].meals[1].p)) < 0.01);
  T("journée trop courte en protéines : signalée", MT.mtCheck(Q, c).bad.some(b => b.di === 0 && b.why === "protéines"));
  const cr = Object.assign({}, c, { reel: i => i ? null : { kcal: 600, p: P.days[0].meals[1].p, c: 60, f: 10 } }); T("ce qui a été mangé à la place compte", Math.abs(MT.mtJour(Q.days[0], 0, cr).p - somme(P.days[0])) < 0.01);
  T("repas noté : compté par le journal, pas deux fois", Math.abs(MT.mtJour(P.days[0], 0, Object.assign({}, cr, { noted: (d, m) => d === 0 && m === 1 })).p - somme(P.days[0])) < 0.01);
  for (const mi of [0, 2, 3]) { const l = MT.mtOptions(Q, 0, mi, c), av = MT.mtJour(Q.days[0], 0, c).p; T("idées ce jour-là : objectif tenu, ou manque dit et jamais moins qu'avant", l.every(o => { const p = MT.mtJour(MT.mtReplace(Q, 0, mi, o.meal).days[0], 0, c).p; return l.manque ? p >= av - 0.06 && l.manque.p > 0 : p >= 160 - 0.06; }), [mi, l.length, l.manque]); }
  const et = Object.assign({}, c, { no: (a, b, f) => f && (f.allergens || []).includes("en:milk") ? "Lait" : null }), R = { days: [{ day: "x", meals: [{ meal: "Déjeuner", name: "x", kcal: 2450, p: 170, c: 1, f: 1, ingredients: [{ name: "Barre", g: 10, allergens: ["en:milk"] }] }] }] };
  T("l'étiquette d'un ingrédient arrive jusqu'au contrôle", MT.mtCheck(R, et).bad.some(b => b.why === "Lait"));
  const pc = { days: [{ day: "x", meals: [{ meal: "Déjeuner", name: "x", kcal: 1, p: 1, c: 1, f: 1, ingredients: [{ name: "Galette", g: 0, pc: 2 }] }] }] }; T("pièces de poids inconnu : prix inconnu, dit", MT.mtCost(pc, c).unknown.join() === "Galette" && MT.mtCost(pc, c).n === 1); T("pièces au prix connu : comptées", MT.mtCost(pc, Object.assign({}, c, { pieces: (n, q) => q * 1.5 })).cost === 3);
  const m = P.days[0].meals[1], rec = (k, kp = k) => ({ id: "r", name: "R", portions: 1, per: { kcal: m.kcal * k, p: m.p * kp, c: m.c * k, f: m.f * k }, ings: [{ name: "Riz blanc", g: 100 }] });
  const a = MT.mtMettre(P, 0, 1, rec(1 / 1.5), c); T("recette plus petite : portion ajustée", a.ok && a.por === 1.5, [a.ok, a.por]); const b = MT.mtMettre(P, 0, 1, rec(1, 0.1), c); T("recette pauvre en protéines : refusée, manque chiffré", !b.ok && b.dp > 10, [b.ok, b.dp]);
  T("valeurs inconnues : jamais validée", MT.mtMettre(P, 0, 1, { id: "r", name: "R", portions: 1, per: { kcal: null, p: null, c: null, f: null }, ings: [{ name: "Riz blanc", g: 100 }] }, c).inconnu === true);
}
console.log(`\n${ok}/${ok + ko} vérifications`); process.exit(ko ? 1 : 0);
