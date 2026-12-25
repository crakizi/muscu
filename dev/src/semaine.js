// ===================== MA SEMAINE (Cuisine) : la semaine de repas, « Mon budget de la semaine », « Créer ma diète » =====================
// Les calculs sont dans moteur.js (purs) ; ici : les données de la personne (profil, journal, frigo, prix) et les écrans.
// Document « mealplan » inchangé ; champs ajoutés, facultatifs : days[].date et type, meals[].rid / por / hab / chg / other,
// start, title, src ("moteur"), shop (jour où la liste de courses a été faite). Une entrée du journal notée depuis la semaine
// porte « pm » (quel repas) et « ings » (ses ingrédients) : c'est le journal qui dit si un repas est noté, jamais deux endroits.
// Règle : un remplacement proposé par le budget n'est appliqué qu'après « Garder ».

// ---------- Explorer, rangée « Diètes » : seulement ce qui existe vraiment ----------
function dietCards() {
  const P = smPlan(), l = [{ u: "cuisine", t: "✨ Faite pour moi", s: smSport() ? "Selon ton profil et tes séances" : "Selon ton profil", act: "smGo", v: "diete", q: "diète faite pour moi semaine repas" }];
  if (P && P.days[P.days.length - 1].date >= todayKey()) l.push({ u: "cuisine", t: "📅 " + (P.title || "Ma semaine"), s: P.days.length === 1 ? "1 jour" : `${P.days.length} jours`, act: "kTab", v: "plan", q: "ma semaine diète repas" });
  return l;
}

// ---------- petits outils ----------
const SM_EMO = { poulet: "🍗", cuisse: "🍗", dinde: "🍗", boeuf: "🥩", porc: "🥩", oeuf: "🥚", thon: "🐟", saumon: "🐟", sardine: "🐟", cabillaud: "🐟", tofu: "🍲", seitan: "🍲", edamame: "🫛", lentille: "🍲", corail: "🍲", poischiche: "🍲", haricotrouge: "🫘", avoine: "🥣", skyr: "🥛", fromageblanc: "🥛", yaourt: "🥛", dessertsoja: "🥛", paincomplet: "🍞", galetteriz: "🍘", banane: "🍌", pomme: "🍎", jambon: "🥪" };
const SM_EMO_CAT = { oeufs: "🥚", laitier: "🥛", fromage: "🧀", viande: "🍗", poisson: "🐟", legume: "🥗", fruit: "🍎", boisson: "🥤", feculent: "🍚" };
function smEmoji(m) { const l = (m.ingredients || m.ings || []).filter(i => !i.sup); for (const i of l.slice(0, 1)) { const k = mtKey(i.name) || smAlias(i.name); if (k && SM_EMO[k]) return SM_EMO[k]; if (/b(oe|œ)uf|ternera/i.test(i.name)) return "🥩"; } return SM_EMO_CAT[guessCat((l[0] && l[0].name) || m.name || "")] || "🍽️"; }
const smNb = v => Math.round(v).toLocaleString("fr-FR").replace(/\u202f/g, " ");
function smCur() { try { return pnState().cur || "EUR"; } catch (e) { return "EUR"; } }
// « 46 € », « 4,60 € » sous 10
function smEur(v, cur) { const s = Math.abs(v) >= 9.95 ? smNb(v) : (Math.round(v * 100) / 100).toFixed(2).replace(".", ","); const c = cur || smCur(); return s + " " + (c === "EUR" ? "€" : pnCurSymbol(c)); }
const smCap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const smJours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const smJour = k => smCap(smJours[parseKey(k).getDay()]);
const smEcart = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
function smSport() { return !(typeof appMode === "function" && appMode() === "nutri"); } // partie sport cochée (Profil › Mon app sert à)

// ---------- le plan et ses dates ----------
// Un plan d'avant n'a pas de dates : ses jours (« Lundi »…) sont placés à partir de sa création, et reviennent chaque semaine comme avant.
function smPlan() {
  const P = mealPlan(); if (!P) return null; const today = todayKey();
  if (P.days.every(d => /^\d{4}-\d\d-\d\d$/.test(d.date || ""))) return P;
  const c = +P.created ? dateKey(new Date(+P.created)) : today; let k = c;
  P.days = P.days.map((d, i) => { const w = smJours.indexOf(normN(d.day)); let x = i ? addDays(k, 1) : c; if (w >= 0) while (parseKey(x).getDay() !== w) x = addDays(x, 1); k = x; return Object.assign(d, { date: x }); });
  const fin = P.days[P.days.length - 1].date, per = Math.ceil((smEcart(P.days[0].date, fin) + 1) / 7) * 7;
  if (fin < today) { const dec = Math.ceil(smEcart(fin, today) / per) * per; P.days.forEach(d => d.date = addDays(d.date, dec)); }
  P.rec = true; return P; // rec : revient chaque semaine
}
const smSave = P => { const Q = clone(P); if (Q.rec) { delete Q.rec; Q.days.forEach(d => delete d.date); } Store.set("mealplan", Q); };
const smPm = (P, di, mi) => `${P.created || 0}:${P.days[di].date}:${mi}`;
// lignes du journal d'un jour du plan : [{ e, k }] ou null, repas par repas. Un repas cuisiné en avance est noté le jour où il est mangé :
// son identifiant (pm) est donc cherché aussi les jours d'avant. Une ligne sans identifiant ne vaut que pour un seul repas du même nom.
function smNotes(P, di) {
  const d = P.days[di], out = d.meals.map(() => null), ids = d.meals.map((m, mi) => smPm(P, di, mi)), es = k => day(k).entries || [], par = k => es(k).forEach(e => { const mi = e.pm ? ids.indexOf(e.pm) : -1; if (mi >= 0 && !out[mi]) out[mi] = { e, k }; });
  par(d.date); const c = P.created ? dateKey(new Date(+P.created)) : "", t = todayKey(); for (let i = 1; i <= 14 && out.some(x => !x); i++) { const k = addDays(d.date, -i); if (k < c) break; if (k <= t) par(k); }
  const pris = new Set(); [true, false].forEach(avec => es(d.date).forEach(e => { if (e.pm || pris.has(e) || !!e.meal !== avec) return; const mi = d.meals.findIndex((m, x) => !out[x] && normN(m.name) === normN(e.name) && (!avec || mealSlot(e.meal) === mealSlot(m.meal))); if (mi >= 0) { out[mi] = { e, k: d.date }; pris.add(e); } }));
  return out;
}
const smFind = (P, di, mi) => smNotes(P, di)[mi] || null;
const smNoted = (P, di, mi) => !!smFind(P, di, mi);
const smNotedM = P => { const M = {}; return (di, mi) => !!(M[di] || (M[di] = smNotes(P, di)))[mi]; }; // relu une seule fois par calcul
const smSkip = P => { const N = smNotedM(P); return (di, mi) => P.days[di].date < todayKey() || !!P.days[di].meals[mi].other || N(di, mi); };
// repas avec une allergie : jamais dans les courses ni dans le prix, jamais remis par le budget ; il reste visible, à remplacer
const smAllergie = m => pnJuge(m).al.length > 0;
const smHors = P => { const s = smSkip(P), M = {}; return (di, mi) => { if (s(di, mi)) return true; const k = di + ":" + mi; return k in M ? M[k] : (M[k] = smAllergie(P.days[di].meals[mi])); }; };
// plat prévu à cette date pour ce moment, pas encore noté (accueil.js : « prochain repas ») ; jamais un plat que le profil interdit
function smPlat(k, slot) { const P = smPlan(), di = P ? P.days.findIndex(x => x.date === k) : -1; if (di < 0) return null; const N = smNotes(P, di); return P.days[di].meals.find((m, mi) => mealSlot(m.meal) === slot && !m.other && !N[mi] && pnJuge(m).etat !== "interdit") || null; }

// ---------- ce que le moteur a besoin de savoir ----------
let _smIx = { f: null, m: null };
function smById(id) { if (typeof AL === "undefined" || AL.state !== "ok" || !AL.foods) return null; if (_smIx.f !== AL.foods) _smIx = { f: AL.foods, m: new Map(AL.foods.map(x => [x.id, x])) }; return _smIx.m.get(id) || null; }
// autres noms courants d'un aliment CRU du moteur (plans et recettes écrits autrement) ; rien d'approchant : inconnu reste inconnu
const SM_ALIAS = { poulet: "poulet,filet de poulet,filets de poulet,escalope de poulet,escalopes de poulet,blancs de poulet", dinde: "dinde,filet de dinde,blanc de dinde,escalopes de dinde", boeuf: "boeuf hache,viande hachee 5%,steak hache 5%,boeuf hache 5% mg", oeuf: "oeuf,oeufs entiers", thon: "thon,thon au naturel,thon en boite", saumon: "saumon,saumon frais,filet de saumon,pave de saumon", cabillaud: "cabillaud,filet de cabillaud", tofu: "tofu,tofu ferme", lentille: "lentilles vertes,lentilles seches", corail: "lentilles corail", riz: "riz,riz basmati,riz thai,riz blanc cru", pates: "pates,pates seches,spaghetti,penne", semoule: "semoule,couscous", boulgour: "boulgour", pdt: "pomme de terre", patate: "patate douce", haricotvert: "haricot vert", courgette: "courgette", carotte: "carotte", epinard: "epinard,epinards frais", tomate: "tomate,tomates cerises", champignon: "champignon,champignons", poivron: "poivron", banane: "bananes", pomme: "pommes", orange: "oranges", skyr: "skyr", fromageblanc: "fromage blanc,fromage blanc 0%", yaourt: "yaourt,yaourt nature", lait: "lait", avoine: "flocons d avoine,avoine", huile: "huile", amande: "amande", noix: "cerneaux de noix", cacahuete: "beurre de cacahuetes", jambon: "jambon" };
let _smAl = null;
function smAlias(name) { if (!_smAl) { _smAl = new Map(); Object.keys(SM_ALIAS).forEach(k => SM_ALIAS[k].split(",").forEach(a => _smAl.set(a, k))); } if (/\bcuite?s?\b/i.test(name)) return null; return _smAl.get(normN(name).replace(/['’]/g, " ").replace(/\s+/g, " ").trim()) || null; }
function smByName(name) {
  const n = String(name || ""), mien = Object.values(myFoods()).find(f => f.name === n) || (typeof AL !== "undefined" && AL.byName && AL.byName.get(n)) || FOODS_BASE.find(f => f.name === n); if (mien) return mien;
  const k = smAlias(n); return k ? mtFiche(k, { byId: smById, byName: x => FOODS_BASE.find(f => f.name === x) || null }) : null;
}
// « Pomme » ne vaut pas pour « Pommes de terre » : la ressemblance de noms (cuisine2.js) est vérifiée ici
const smPareil = (a, b) => { const t = s => /pommes? de terre|patates?( douces?)?\b/.test(normN(s)), c = s => /\bcuite?s?\b/i.test(s), d = s => /douce/.test(normN(s)); return t(a) === t(b) && d(a) === d(b) && c(a) === c(b); };
// prix : celui des courses (costOf : la personne, sinon son pays). Deux précautions : un prix noté pour un aliment au nom proche ne
// compte pas, et le poids d'une pièce vient de nos repères quand la fiche ne le dit pas
function smPrice(name) {
  const p = priceOf(name), k = mtKey(name), gp = k && MT_FOODS[k][7]; if (p && p.price > 0 && !smPareil(name, p.name || name)) return null;
  const kg = costOf(name, 1000, 0); if (kg > 0) return { price: kg, per: "kg", g: 0 };
  const pc = gp ? costOf(name, 0, 1) : null; return pc > 0 ? { price: pc, per: "pc", g: gp } : null;
}
// ce qu'il y a chez soi : tous les paquets ; au placard on ne pèse pas : il y en a assez, sauf « presque fini » (même règle que la liste)
function smHave(name) {
  const st = fridgeStock(name), at = smAttente(name); if (!st || !smPareil(name, st.it.name)) return at;
  const pl = st.lots.filter(fgStaple); return pl.length ? (pl.some(i => fgLvl(i) !== "presque") ? 1e6 : at) : Math.max(0, st.g || 0) + at;
}
// acheté (coché) mais pas encore rangé : déjà payé, donc déjà là, en grammes
function smAttente(name) { return shopAll().filter(s => s.done && s.tor && normN(s.name) === normN(name)).reduce((t, s) => t + (+(s.got ?? s.qty) || 0) * (s.unit === "pc" ? shopGp(s.name) || 100 : 1), 0); }
// prix de ce qui manque pour un aliment compté en pièces ; null = on ne sait pas (dit « prix inconnu »)
function smPieces(name, pc) {
  const st = fridgeStock(name), gp = shopGp(name), ok = st && smPareil(name, st.it.name), en = (q, u) => u === "pc" ? q : gp ? q / gp : 0; if (ok && st.lots.some(i => fgStaple(i) && fgLvl(i) !== "presque")) return 0;
  const la = (ok ? st.lots.filter(i => !fgStaple(i)).reduce((t, i) => t + en(+i.qty || 0, i.unit), 0) : 0) + shopAll().filter(s => s.done && s.tor && normN(s.name) === normN(name)).reduce((t, s) => t + en(+(s.got ?? s.qty) || 0, s.unit), 0);
  return pc - la <= 0.05 ? 0 : costOf(name, 0, pc - la);
}
function smNo(a, b, f) { for (const n of new Set([a, b])) { const w = pnUn({ name: n, brand: f && f.brand, allergens: f && f.allergens }); if (w.al.length) return w.al[0]; if (w.av) return w.av; } return null; }
function smTargets(k) { // sans la partie sport : les mêmes objectifs tous les jours
  if (!smSport()) { const T = targets(); return { kcal: T.kcal, p: T.p, c: T.c, f: T.f, type: "" }; }
  const T = dayTargets(k); return { kcal: T.kcal, p: T.p, c: T.c, f: T.f, type: T.type || "" };
}
// recettes de la personne, « 3 œufs » traduits en grammes quand on connaît le poids d'une pièce
function smRecs() { return czRecipes().map(r => Object.assign({}, r, { ings: r.ings.map(i => +i.g > 0 || !(i.pc > 0) ? i : (g => g ? { name: i.name, g: Math.round(i.pc * g) } : i)((smAlias(i.name) && MT_FOODS[smAlias(i.name)][7]) || gPerPcOf(i.name))) })); }
function smCtx(P, o = {}) {
  const T = {}, prix = {}, chez = {}, memo = (m, f) => n => n in m ? m[n] : (m[n] = f(n));
  const dates = P ? P.days.map(d => d.date) : o.dates;
  return Object.assign({ days: dates.length, dayName: i => smJour(dates[i]), targets: i => T[i] || (T[i] = smTargets(dates[i])), byId: smById, byName: memo({}, smByName), no: smNo,
    price: memo(prix, smPrice), have: memo(chez, smHave), pieces: smPieces, recipes: smRecs(), skip: P ? smHors(P) : null }, P ? { noted: smNotedM(P), reel: memo({}, i => dayTotals(dates[i])) } : {}, o);
}

// ---------- budget ----------
// budget de la semaine : celui de la Cuisine, sinon celui du profil nutrition (par mois : ramené à la semaine)
const smParSemaine = b => b && +b.amount > 0 ? Math.round(+b.amount / (b.per === "mois" ? 365 / 12 / 7 : 1)) : 0;
function smWeekBudget() { const w = +priceDoc().week || 0; return w > 0 ? w : smParSemaine((Store.get("profile", {}) || {}).budget); }
const smPlanBudget = P => smWeekBudget() * P.days.length / 7;
// achats depuis le début de la semaine : { dep : dans la monnaie de la personne, autres : [[monnaie, total]], np : achats sans prix, nommés si possible }
function smSpent(P) {
  const t0 = parseKey(P.days[0].date).getTime(), D = shopDoc(), L = (D.log || []).filter(l => l.t >= t0), A = {}; let dep = 0;
  L.forEach(l => { if (!(+l.cost > 0)) return; if (czCurOk(l)) dep += +l.cost; else A[l.cur] = (A[l.cur] || 0) + +l.cost; });
  return { dep, autres: Object.entries(A), np: L.filter(l => l.np).map(l => ((D.items || []).find(i => i.id === l.id) || {}).name || "") };
}
function smSpentTxt(D) {
  const l = []; if (D.dep > 0 || D.autres.length) l.push(`Déjà dépensé cette semaine : ${[...(D.dep > 0 ? [smEur(D.dep)] : []), ...D.autres.map(([c, v]) => smEur(v, c))].join(" + ")}.`);
  if (D.autres.length) l.push("Les autres monnaies ne sont pas comptées dans ton budget.");
  const n = D.np.length, noms = [...new Set(D.np.filter(Boolean))]; if (n) l.push(noms.length ? `Achetés sans prix connu, pas comptés : ${noms.slice(0, 4).join(", ")}${noms.length > 4 || noms.length < new Set(D.np).size ? "…" : "."}` : n === 1 ? "1 achat sans prix connu, pas compté." : `${n} achats sans prix connu, pas comptés.`);
  return l.join(" ");
}
function smMoney(P) {
  const C = mtCost(P, smCtx(P)), B = smPlanBudget(P), dep = smSpent(P).dep;
  return { cost: C.cost, unknown: C.unknown, n: C.n, known: C.known, spent: dep, budget: B, over: B > 0 && C.cost + dep > B * 1.005 };
}
// un budget changé dans le profil nutrition vaut aussi pour la Cuisine (jamais deux budgets différents)
if (typeof pnSave === "function") { const f0 = pnSave; pnSave = function (o) { const r = f0.apply(this, arguments);
  try { if (o && "budget" in o && +priceDoc().week) { const d = clone(priceDoc()), b = (Store.get("profile", {}) || {}).budget; d.week = smParSemaine(b) || null; Store.set("prices", d); } } catch (e) {} return r; }; }

// ---------- liste de courses qui suit (un changement se propage) ----------
// quantités encore utiles : repas à venir, pas notés
function smIngs(P) { const m = new Map(), sk = smHors(P); P.days.forEach((d, di) => d.meals.forEach((x, mi) => { if (sk(di, mi)) return; (x.ingredients || []).forEach(i => { const k = normN(i.name), o = m.get(k) || { name: i.name, g: 0, pc: 0 }; o.g += +i.g || 0; if (!(+i.g > 0)) o.pc += +i.pc || 0; m.set(k, o); }); })); return [...m.values()].map(o => Object.assign({ name: o.name }, o.g > 0 ? { g: Math.round(o.g) } : {}, o.pc > 0 || !(o.g > 0) ? { pc: o.pc || 1 } : {})); }
// ce qu'on demande à la liste : les repas à venir. La liste compte ce qui a été acheté cette semaine même si c'est déjà mangé : ce qui en
// est parti depuis est rajouté ici, sinon il manquerait des courses pour les jours suivants. Sans achat récent : rien à rajouter.
function smWant(P) {
  const l = smIngs(P); if (typeof shopHave !== "function" || typeof shopAll !== "function") return l;
  return l.map(i => { if (!(i.g > 0)) return i; const h = shopHave(i.name, "g"); if (!h.bought || (h.it && typeof fgStaple === "function" && fgStaple(h.it))) return i;
    return Object.assign({}, i, { g: Math.round(i.g + Math.max(0, h.q - (h.it ? haveG(h.it) : 0) - smAttente(i.name))) }); });
}
const smLabel = P => P.title && P.title !== "Ma semaine" ? P.title : "ta semaine";
// le plan sans les repas retirés (« autre chose ce jour-là »), pour comparer deux états
const smVu = Q => Object.assign({}, Q, { days: Q.days.map(d => d.meals && d.meals.some(m => m.other) ? Object.assign({}, d, { meals: d.meals.map(m => m.other ? Object.assign({}, m, { ingredients: [] }) : m) }) : d) });
const smListed = P => !!P && (!!P.shop || shopItems().some(s => !s.done && (s.src === "plan" || (s.srcs && s.srcs.plan))));
// met la liste en accord avec la semaine, sans jamais toucher à ce que la personne a ajouté ou coché
function smSync(P, avant) {
  const u = smUne(P, avant), r = smSyncPlan(P, avant); if (!u || !r) return u || r;
  return { added: [...u.added, ...r.added], removed: [...u.removed, ...r.removed], changed: [...u.changed, ...r.changed], cost: { before: u.cost.before, after: r.cost.after } };
}
// courses ajoutées pour UN repas depuis sa fiche (origine « rec:<repas> », gardées dans P.une) : elles suivent ce repas. Remplacé → les
// ingrédients du nouveau ; retiré, noté, ou semaine refaite → enlevées. Un article coché ou ajouté à la main n'est jamais retiré.
function smUne(P, avant) {
  const L = [...new Set([...(P && P.une || []), ...(avant && avant.une || [])])]; if (!L.length || typeof shopSync !== "function") return null; let out = null; const hors = smHors(P), sig = m => m.other ? "" : JSON.stringify([m.name, m.ingredients]);
  L.forEach(cle => { let di = -1, mi = -1; P.days.forEach((d, a) => d.meals.forEach((m, b) => { if ("rec:" + smPm(P, a, b) === cle) { di = a; mi = b; } }));
    const m = di >= 0 ? P.days[di].meals[mi] : null, v = m && avant && avant.days[di] && avant.days[di].meals[mi], vide = !m || hors(di, mi); if (!vide && !(v && sig(v) !== sig(m))) return;
    const r = shopSync(cle, m ? m.name : "", vide ? [] : m.ingredients); if (!(r.added.length + r.removed.length + r.changed.length)) return;
    out = out ? { added: [...out.added, ...r.added], removed: [...out.removed, ...r.removed], changed: [...out.changed, ...r.changed], cost: { before: out.cost.before, after: r.cost.after } } : r; });
  return out;
}
function smSyncPlan(P, avant) {
  if (!smListed(P)) return null;
  if (typeof shopSync === "function") return shopSync("plan", smLabel(P), smWant(P));
  if (!avant) return null; const D = mtDiff(smVu(avant), smVu(P)), cout = () => shopItems().filter(s => !s.done).reduce((t, s) => t + (shopCost(s) || 0), 0), c0 = cout();
  if (D.less.length) saveShop(d => { D.less.forEach(x => { const s = d.items.find(i => !i.done && i.src === "plan" && normN(i.name) === normN(x.name) && i.unit === "g"); if (s) s.qty = Math.round((s.qty - x.g) / 10) * 10; }); d.items = d.items.filter(i => i.done || i.src !== "plan" || i.unit !== "g" || i.qty > 0); });
  if (D.more.length) shopAddMissing(D.more.map(x => ({ name: x.name, g: x.g })), "plan");
  return { added: D.more, removed: D.less.filter(x => x.fini), changed: [], cost: { before: c0, after: cout() } };
}
const smNoms = l => (l || []).map(x => typeof x === "string" ? x : x.name || "").filter(Boolean);
const smQte = g => g >= 1000 ? `${r1(g / 1000)} kg` : `${r0(g)} g`;
function smFlashSet(txt) { S.smFlash = { txt, t: Date.now() }; clearTimeout(smFlashSet.t); smFlashSet.t = setTimeout(() => { S.smFlash = null; document.querySelectorAll(".smflash").forEach(e => e.remove()); }, 9000); }
function smFlashHTML() { const f = S.smFlash; return f && Date.now() - f.t < 9000 ? `<div class="smflash" role="status">✓ ${esc(f.txt)}</div>` : ""; }
// après un changement de la semaine : liste + bandeau vert court. avant = le plan d'avant, pour dire ce qui bouge.
function smPropage(P, avant) {
  const r = smSync(P, avant); if (!r) return false; const D = avant ? mtDiff(smVu(avant), smVu(P)) : null, bouts = [];
  if (D) { D.less.filter(x => x.fini).slice(0, 2).forEach(x => bouts.push("− " + mtShort(x.name).toLowerCase())); D.more.filter(x => x.neuf).slice(0, 2).forEach(x => bouts.push(`+ ${mtShort(x.name).toLowerCase()} ${smQte(x.g)}`)); }
  else { smNoms(r.removed).slice(0, 2).forEach(n => bouts.push("− " + mtShort(n).toLowerCase())); smNoms(r.added).slice(0, 2).forEach(n => bouts.push("+ " + mtShort(n).toLowerCase())); }
  const d = r.cost && r.cost.after != null && r.cost.before != null ? r.cost.after - r.cost.before : 0; if (!bouts.length && Math.abs(d) < 0.05 && !(r.changed || []).length) return false;
  const quoi = bouts.length ? bouts.join(", ") : "quantités ajustées";
  smFlashSet(Math.abs(d) >= 0.05 ? `Liste mise à jour : ${quoi} · ${d < 0 ? "−" : "+"}${smEur(Math.abs(d))}` : `Liste mise à jour : ${quoi}`); return true;
}
// frigo changé (ajout, scan, repas noté, produit jeté) : la liste suit, une seule fois par changement, jamais pendant l'affichage
const smFrigoSig = () => JSON.stringify(((Store.get("fridge", null) || {}).items || []).map(i => [i.name, i.qty, i.unit, i.zone]));
let _smSig = null, _smT = 0;
Store.on(() => { try { const s = smFrigoSig(); if (_smSig === null) { _smSig = s; return; } if (s === _smSig) return; _smSig = s; clearTimeout(_smT);
  if (typeof shopSync !== "function") return; _smT = setTimeout(() => { const P = smPlan(); if (P && (smListed(P) || (P.une || []).length) && smPropage(P) && S.tab === "fridge") render(); }, 700); } catch (e) {} });

// ---------- petite annulation (5 s) ----------
let _smU = null, _smUT = 0;
// même règle que le frigo (fgSnap, fgSnapEnd, fgBack0) : « Annuler » défait seulement ce que le geste a changé ; ce qui est arrivé
// entre-temps (autre appareil, autre écran) reste
function smUndoable(ids, msg, fn) { const S0 = fgSnap(...ids).map(([k, v]) => [k, v == null && SM_VIDE[k] ? clone(SM_VIDE[k]) : v]), m = fn() || msg; _smU = fgSnapEnd(S0); $$(".toast").forEach(x => x.remove()); clearTimeout(_smUT);
  const t = document.createElement("div"); t.className = "toast htoast"; t.setAttribute("role", "status"); t.innerHTML = `<span>${esc(m)}</span><button data-act="smUndo">Annuler</button>`; document.body.appendChild(t); _smUT = setTimeout(() => { t.remove(); _smU = null; }, 6000); }
const SM_VIDE = { shoplist: { items: [], log: [] }, mealplan: {}, prices: { items: {}, week: null }, profile: {} };
// les jours et les repas n'ont pas d'identifiant : on compare repas par repas, à la même place (cur : maintenant, b : avant le geste, a : après)
function smDefait(cur, b, a) {
  const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y), L = [cur, b, a]; if (eq(b, a)) return cur; if (eq(cur, a)) return clone(b);
  if (L.every(Array.isArray)) return L.every(x => x.length === cur.length) ? cur.map((x, i) => smDefait(x, b[i], a[i])) : cur;
  return L.every(x => x && Array.isArray(x.meals) && x.date === cur.date) ? Object.assign({}, cur, { meals: smDefait(cur.meals, b.meals, a.meals) }) : cur;
}

// ---------- « déjà noté depuis le frigo ? » ----------
// un produit marqué « Mangé » depuis le frigo puis le repas qui le contient : la question de l'écran Frigo est posée, et « c'est le
// même » retire la ligne écrite par le frigo (le repas entier, lui, reste). Rend la fonction à appeler une fois le repas noté.
function smDoublon(k) {
  if (k !== todayKey() || typeof fgWatch !== "function" || typeof fgDupSheet !== "function") return () => {};
  const W = fgWatch(); return () => { const H = W.end(false); H.forEach(h => { const l = fgLogItems().find(x => x.id === h.log); h.day = k; h.e = l && l.e || null; }); if (H.length) { S.fgDupQ = [...(S.fgDupQ || []), ...H]; openSheet(fgDupSheet); } };
}

// ---------- noter un repas ----------
// valeurs pour 100 g : les 4 macros du repas ; fibres, sucres, sel… seulement si on les connaît pour TOUS ses ingrédients (jamais « 0 »)
function smPer100(m, P) {
  const g = (m.ingredients || []).reduce((t, i) => t + (+i.g || 0), 0) || 100, per100 = {}, X = { byId: smById, byName: smByName };
  MT_K.forEach(k => { if (m[k] != null) per100[k] = m[k] / g * 100; }); // inconnu : absent, pas 0
  const l = (m.ingredients || []).map(i => [mtFoodOf(i, X), +i.g || 0]); if (l.length && l.every(([f, q]) => f && q > 0)) ["fib", "sugar", "satfat", "salt"].forEach(k => { if (l.every(([f]) => f.per100[k] != null)) per100[k] = l.reduce((t, [f, q]) => t + f.per100[k] * q / 100, 0) / g * 100; });
  return { per100, g };
}
// retire des ingrédients du frigo. En pièces : autant de pièces, ou leur poids s'il est connu ; sinon rien, et le nom est rendu (non)
function smRetire(ings) {
  let out = 0; const non = []; (ings || []).forEach(i => { let q = +i.g || 0; const pc = +i.pc || 0; if (!(q > 0) && pc > 0) { const it = fridgeFind(i.name); if (!it) return; const gp = shopGp(i.name); q = it.unit === "pc" ? pc * pcG(it) : fgStaple(it) ? 1 : gp ? pc * gp : 0; if (!q) { non.push(i.name); return; } }
    if (q > 0 && fridgeConsume(i.name, q)) out++; }); return { out, non };
}
const smNonTxt = l => l.length ? ` · à retirer toi-même : ${[...new Set(l.map(n => mtShort(n).toLowerCase()))].join(", ")}` : "";
const smIngJ = (l, n = 1) => l.map(i => Object.assign({ name: i.name, g: Math.round((+i.g || 0) * n) }, !(+i.g > 0) && +i.pc > 0 ? { pc: +i.pc * n } : {})); // ingrédients gardés avec la ligne du journal
// préparation faite pour ce repas (cuisiné sans le manger) : ses ingrédients sont déjà sortis du frigo
const smPrepare = id => (Store.get("batch", { items: [] }).items || []).find(b => b.pm === id && b.left > 0) || null;
function smPrend(id, n) { const d = clone(Store.get("batch", { items: [] })), b = (d.items || []).find(x => x.pm === id && x.left > 0); if (!b) return 0; const q = Math.min(n, b.left); b.left = Math.round((b.left - q) * 100) / 100; Store.set("batch", d); return q; }
function smEat(P, di, mi) { // note au jour du repas, retire ses ingrédients du frigo une seule fois
  const d = P.days[di], m = d.meals[mi]; if (!m || smNoted(P, di, mi)) return null;
  const k = d.date <= todayKey() ? d.date : todayKey(), { per100, g } = smPer100(m, P), dd = clone(day(k)); dd.entries = dd.entries || []; dd.acts = dd.acts || [];
  const e = makeEntry({ name: m.name, per100, src: "plan" }, g, mealSlot(m.meal)); e.pm = `${P.created || 0}:${d.date}:${mi}`; e.ings = smIngJ(m.ingredients || []); if (m.rid) e.recipeId = m.rid;
  const b = smPrepare(e.pm), prep = !!b; e.cuit = b ? +b.portions || 1 : 1; dd.entries.push(e); saveDay(k, dd); if (b) smPrend(e.pm, 1); const r = prep ? { out: 0, non: [] } : smRetire(e.ings); smUne(P, null); return { k, out: r.out, non: r.non, prep, e };
}

// ---------- écran Ma semaine ----------
const SM_TYPE = { muscu: "jour de séance", sport: "jour de sport", cardio: "jour de cardio", repos: "repos" };
function smDayHTML(P, di, o = {}) {
  const d = P.days[di], today = todayKey(), T = smTargets(d.date), pass = d.date < today, auj = d.date === today, type = smSport() && T.type ? SM_TYPE[T.type] || "" : "";
  const quand = auj ? "Aujourd'hui" : d.date === addDays(today, 1) ? "Demain" : pass ? `${smJour(d.date)} ${fmtDay(d.date).replace(/^\S+ /, "")}` : smJour(d.date), vus = d.meals.filter(m => !m.other), t = vus.reduce((s, m) => s + (+m.kcal || 0), 0), flou = vus.some(m => m.kcal == null), N = smNotes(P, di);
  const row = (m, mi) => { const not = N[mi], J = not || pass || m.other ? null : pnJuge(m), non = J && !(m.quand && !J.al.length) ? pnRaison(J) : "";
    const etat = not ? `<span class="smok">${not.k !== d.date ? `✓ noté ${not.k === today ? "aujourd'hui" : smJour(not.k).toLowerCase()}` : "✓ noté"}</span>` : m.other ? `<button class="smq" data-act="smOther" data-d="${di}" data-m="${mi}">Remettre</button>` : auj || pass ? `<button class="smq" data-act="mpEat" data-d="${di}" data-m="${mi}" aria-label="${esc(`Noter : ${m.name}`)}">Mangé ?</button>` : "";
    return `<div class="smr${m.other ? " smoff" : ""}"><button class="smrb" data-act="fiOpen" data-src="plan" data-d="${di}" data-m="${mi}"><span class="smi" aria-hidden="true">${m.other ? "🍽️" : smEmoji(m)}</span><span class="smt"><b>${m.other ? "Autre chose ce jour-là" : esc(m.name)}</b><span>${esc(mealSlot(m.meal))}${m.other ? "" : m.kcal == null ? " · calories inconnues" : ` · ${smNb(m.kcal)} kcal`}${m.chg && !m.other ? " · changé" : ""}</span>${non ? `<span class="smwarn">${esc(non)}</span>` : ""}</span></button>${etat}</div>`; };
  const tete = `<b>${quand}${type ? ` <span class="smty">— ${type}</span>` : ""}</b><span class="smk">${flou ? "au moins " : ""}${smNb(t)} kcal</span>`, corps = d.meals.map(row).join("");
  return o.fold ? `<details class="card smday"${(S.smOpen || {})[d.date] ? " open" : ""} data-smday="${d.date}"><summary class="smdh">${tete}</summary>${corps}</details>` : `<div class="card smday"><div class="smdh">${tete}</div>${corps}</div>`;
}
const smLink = (act, v, ic, t, s) => `<button class="smlk" data-act="${act}"${v ? ` data-v="${v}"` : ""}><span class="grow"><b>${ic} ${t}</b>${s ? `<span>${s}</span>` : ""}</span><span aria-hidden="true">›</span></button>`;
function smMoneyLine(P, M) {
  if (!M.n) return ""; if (!M.known) return "prix inconnus"; const reste = `≈ ${smEur(M.cost)} à acheter`;
  return reste + (M.budget ? M.over ? ` · <b class="smwarn">au-dessus du budget</b>` : ` · <b class="smgood">dans le budget</b>` : "");
}
function smWeekHTML() {
  const P = smPlan(), plus = `${batchHTML()}${P && P.batch ? czFold("planBatch", "🍱 Préparer pour plusieurs jours", () => `<div class="card"><div class="sm" style="white-space:pre-wrap">${esc(P.batch)}</div></div>`) : ""}${czFold("planNew", "🔄 Avec des recettes détaillées", mpFormHTML)}${czFold("besoins", "📊 Mes besoins du jour", needsHTML)}`;
  if (!P) return `<div class="card smvide"><h2>Ta semaine de repas</h2><p class="sm">Des repas qui partent de ce que tu manges déjà, calculés sur tes objectifs. La liste de courses et le budget suivent.</p><button class="smbig" data-act="smGo" data-v="diete">Créer ma semaine</button></div>${plus}`;
  const today = todayKey(), i0 = P.days.findIndex(d => d.date >= today), n = P.days.length, fini = i0 < 0, M = smMoney(P), dehors = fini ? "" : P.days[i0].date === today ? `Jour ${i0 + 1} sur ${n}` : `Commence ${smJour(P.days[i0].date).toLowerCase()}`;
  const passes = P.days.map((d, i) => i).filter(i => P.days[i].date < today), suite = fini ? [] : P.days.map((d, i) => i).filter(i => i >= i0);
  return `${smFlashHTML()}<div class="smhead"><h2>${esc(P.title || "Ma semaine")}</h2><button class="smch" data-act="smGo" data-v="diete">Changer</button></div>
    <p class="smline">${fini ? "Ta semaine est finie." : [dehors, smMoneyLine(P, M)].filter(Boolean).join(" · ")}</p>
    ${fini ? `<div class="card smvide"><h2>Et maintenant ?</h2><p class="sm">Refais une semaine, ou reprends la même à partir d'aujourd'hui.</p><button class="smbig" data-act="smGo" data-v="diete">Créer une nouvelle semaine</button><button class="sec smbig2" data-act="smAgain">Reprendre la même</button></div>` : ""}
    ${suite.slice(0, 2).map(i => smDayHTML(P, i)).join("")}${suite.slice(2).map(i => smDayHTML(P, i, { fold: 1 })).join("")}
    ${fini ? "" : `<button class="smbig" data-act="smShop">${M.known ? `🛒 Faire ma liste de courses · ≈ ${smEur(M.cost)}` : "🛒 Faire ma liste de courses"}</button>
    ${smLink("smGo", "budget", "💶", "Mon budget de la semaine", M.budget ? (M.over ? `${smEur(smWeekBudget())} par semaine · faire baisser le total` : `${smEur(smWeekBudget())} par semaine`) : "Choisis un budget, ta semaine s'adapte")}
    ${M.unknown.length && M.known ? `<p class="xs mut smnote">${M.unknown.length === 1 ? `Prix inconnu, pas compté : ${esc(mtShort(M.unknown[0]))}.` : `Prix inconnus, pas comptés : ${esc(M.unknown.slice(0, 4).map(mtShort).join(", "))}${M.unknown.length > 4 ? "…" : "."}`}</p>` : ""}
    <p class="xs mut smnote">Change un repas : la liste de courses et le budget suivent tout seuls.</p>`}
    ${passes.length ? czFold("smPast", passes.length === 1 ? "Jour passé" : `Jours passés (${passes.length})`, () => passes.map(i => smDayHTML(P, i)).join("")) : ""}${plus}`;
}
// le formulaire « plan de repas » d'avant (recettes détaillées écrites par le service) : replié, inchangé
function mpFormHTML() { const T = document.createElement("template"); T.innerHTML = mealPlanHTML(); const f = [...T.content.querySelectorAll(".card")].find(c => c.querySelector("[data-act=mpGo]")); return f ? f.outerHTML : ""; }

// ---------- pages entières : retour ----------
const smTop = (t, act = "smBack") => `<div class="smtop"><button class="smback" data-act="${act}">‹ ${t}</button></div>`;
// « ‹ Explorer » si on vient de là, sinon « ‹ Ma semaine »
const smRet = () => { const n = S.smFrom && S.smFrom !== "fridge" && FI_SRC[S.smFrom]; return smTop(n || "Ma semaine"); };
function smGoto(tab) { if (!["budget", "diete"].includes(S.tab)) S.smFrom = S.tab; S.tab = tab; S.sheet = null; window.scrollTo(0, 0); render(); }

// ---------- Mon budget de la semaine ----------
function smBgInit(P) {
  const ctx = smCtx(P), C = mtCost(P, ctx), D = smSpent(P), dep = D.dep, tot = C.cost + dep, b = smPlanBudget(P) || tot, bas = Math.max(1, Math.floor(tot * 0.4)), haut = Math.max(bas + 5, Math.ceil(Math.max(tot * 1.5, b * 1.1)));
  S.bg = { sig: JSON.stringify(P.days).length + ":" + P.created, v: Math.round(Math.min(haut, Math.max(bas, b))), min: bas, max: haut, C, D, dep, tot, res: null }; smBgCalc(P);
}
function smBgCalc(P) { const B = S.bg; B.res = mtSwap(P, Math.max(0, B.v - B.dep), smCtx(P)); }
function smBgResHTML(P) {
  const B = S.bg, R = B.res, tot = R.cost.after + B.dep, T = P.days.filter(d => d.date >= todayKey()).map(d => smTargets(d.date)), ks = [...new Set(T.map(t => t.kcal))].sort((a, b) => b - a), n = R.changes.length, eco = R.cost.before - R.cost.after;
  const gard = !R.reached ? `<div class="card smst smlow"><b>Au plus bas : ≈ ${smEur(tot)}</b><span>En dessous, il faudrait descendre sous tes protéines ou tes calories du jour. Je m'arrête là.</span></div>`
    : n ? `<div class="card smst smok2"><b>Ta semaine s'adapte, tes objectifs restent</b><span>${smNb(T.length ? T[0].p : 0)} g de protéines par jour gardés · ${ks.length > 2 ? `${smNb(ks[0])} à ${smNb(ks[ks.length - 1])}` : ks.map(smNb).join(" / ")} kcal gardés</span></div>`
    : `<div class="card smst smok2"><b>Ton budget est déjà tenu</b><span>Rien à changer dans ta semaine.</span></div>`;
  const li = R.changes.map(c => `<div class="smsw"><div class="grow"><b><s>${esc(c.from)}</s> → ${esc(c.to)}</b><span>${esc(c.day.toLowerCase())} · ${esc(mealSlot(c.meal).toLowerCase())}${MT_FOODS[mtKey(c.pairs[0].to)][3] === "prot" ? " · même protéines" : " · mêmes calories"}</span></div><b class="smgood">−${smEur(c.save)}</b></div>`);
  return `${gard}${n ? `<div class="card"><div class="row between"><b>${n === 1 ? "1 aliment remplacé" : `${n} aliments remplacés`}</b><b class="smgood">−${smEur(eco)}</b></div>${li.slice(0, S.bgAll ? 99 : 5).join("")}${n > 5 && !S.bgAll ? `<button class="smmore" data-act="smBgAll">Voir les ${n} remplacements</button>` : ""}</div>` : ""}
    ${R.unknown.length ? `<p class="xs mut smnote">Prix inconnus, pas comptés et pas remplacés : ${esc(R.unknown.slice(0, 5).map(mtShort).join(", "))}${R.unknown.length > 5 ? "…" : "."}</p>` : ""}
    <div class="smbtns"><button class="sec" data-act="smBack">Annuler</button><button data-act="smBgKeep">Garder · ≈ ${smEur(tot)}</button></div>`;
}
function viewBudget() {
  const P = smPlan(), h = `${statusBanner()}${smRet()}<h1 class="smh1 smh1b">Mon budget de la semaine</h1>`;
  if (!P) return `${h}<div class="card"><p class="sm">Crée d'abord ta semaine : le budget s'applique à ses repas.</p><button class="smbig" data-act="smGo" data-v="diete">Créer ma semaine</button></div>`;
  if (!S.bg || S.bg.sig !== JSON.stringify(P.days).length + ":" + P.created) smBgInit(P); const B = S.bg;
  if (!B.C.known) return `${h}<div class="card"><h2>Je ne connais pas encore tes prix</h2><p class="sm">Ajoute le prix de quelques aliments que tu achètes souvent : je pourrai estimer ta semaine et la faire baisser.</p><button class="smbig" data-act="smPrix">Ajouter mes prix</button></div>`;
  const n = P.days.length;
  return `${h}<div class="card smbg"><div class="smbgv"><b id="bgV">${smEur(B.v)}</b><span>avant : ≈ ${smEur(B.tot)}</span></div>
      <input type="range" id="bgR" min="${B.min}" max="${B.max}" step="1" value="${B.v}" aria-label="Budget" data-sm="bg"><div class="row between xs mut"><span>${smEur(B.min)}</span><span>${n === 7 ? "pour la semaine" : `pour les ${n} jours de ta semaine`}</span><span>${smEur(B.max)}</span></div>
      <div class="smpm"><button class="sec" data-act="smBgStep" data-v="-1" aria-label="Baisser le budget de 1">−</button><button class="sec" data-act="smBgStep" data-v="1" aria-label="Monter le budget de 1">+</button></div>
      ${smSpentTxt(B.D) ? `<p class="xs mut" style="margin:8px 0 0">${esc(smSpentTxt(B.D))}</p>` : ""}</div>
    <div id="bgres">${smBgResHTML(P)}</div>`;
}
function smBgSet(v) { const P = smPlan(); if (!P || !S.bg) return; S.bg.v = Math.max(S.bg.min, Math.min(S.bg.max, v)); S.bgAll = false; const e = $("#bgV"); if (e) e.textContent = smEur(S.bg.v); clearTimeout(smBgSet.t); smBgSet.t = setTimeout(() => { if (S.tab !== "budget") return; smBgCalc(P); const r = $("#bgres"); if (r) r.innerHTML = smBgResHTML(P); }, 120); }
document.addEventListener("input", e => { if (e.target && e.target.dataset && e.target.dataset.sm === "bg") smBgSet(+e.target.value); });
document.addEventListener("change", e => { if (e.target && e.target.dataset && e.target.dataset.sm === "bg") e.target.blur(); });
document.addEventListener("toggle", e => { const d = e.target && e.target.dataset && e.target.dataset.smday; if (d) (S.smOpen = S.smOpen || {})[d] = e.target.open; }, true);

// ---------- Créer ma diète ----------
// repas d'une entrée sans repas : d'après l'heure, seulement si elle a été notée le jour même
function smSlotOf(e, k) { if (e.meal) return mealSlot(e.meal); if (!e.t || dateKey(new Date(e.t)) !== k) return ""; const h = new Date(e.t).getHours() + new Date(e.t).getMinutes() / 60; return h >= 4 && h < 10.5 ? "Petit-déj" : h >= 11.5 && h < 15 ? "Déjeuner" : h >= 15 && h < 18.5 ? "Collation" : h >= 18.5 ? "Dîner" : ""; }
function smFamilles() { const P = PN(), av = pnPrefs().av; return P.avoid.filter(g => !g.hide && g.id !== "alcool" && g.id !== "champignons" && !av.has(g.id) && !(["porc", "boeuf", "volaille"].includes(g.id) && av.has("viande"))).map(g => ({ id: g.id, l: g.l, t: n => pnHit(pnNorm(n), g.w, g.x) })); }
function smHabits() {
  const t = todayKey(), J = []; for (let i = 1; i <= 28; i++) { const k = addDays(t, -i); J.push({ day: k, entries: (day(k).entries || []).filter(e => !e.suppOf && !e.oilOf && e.src !== "plan").map(e => ({ meal: smSlotOf(e, k), name: e.name, g: e.g, per100: e.per100 })) }); }
  const H = mtHabits(J, { families: smFamilles() }), ids = new Set(H.never.map(x => x.id)); if (ids.has("viande")) H.never = H.never.filter(x => !["porc", "boeuf", "volaille"].includes(x.id)); return H;
}
function smDtInit() { S.dt = { H: smHabits(), off: {}, days: 7, meals: 4, t: Date.now() }; }
const smDates = n => Array.from({ length: n }, (_, i) => addDays(todayKey(), i));
function viewDiete() {
  if (!S.dt) smDtInit(); const D = S.dt, H = D.H, s = pnState(), P0 = smPlan(), dates = smDates(D.days), T = dates.map(smTargets), haut = T.reduce((a, b) => b.kcal > a.kcal ? b : a), bas = T.reduce((a, b) => b.kcal < a.kcal ? b : a), seances = smSport() ? smDates(7).filter(k => smTargets(k).type !== "repos").length : 0;
  const tog = (k, on, a, b) => `<button class="smtg${on ? " on" : ""}" data-act="smTog" data-v="${esc(k)}" aria-pressed="${on}">${on ? a : b}</button>`;
  const hab = H.keep.map((x, i) => { const k = "k" + i, noms = x.items.map((g, j) => j ? mtShort(g.name).toLowerCase() : mtShort(g.name)).join(", "); return `<div class="smsw"><div class="grow"><b>${esc(noms)}</b><span>${x.meal === "Petit-déj" ? "le matin" : "en collation"} · ${x.n} fois sur ${x.of} jours notés</span></div>${tog(k, !D.off[k], "gardé", "laissé")}</div>`; })
    .concat(H.daily.map((x, i) => { const k = "d" + i; return `<div class="smsw"><div class="grow"><b>${esc(mtShort(x.name))}</b><span>${smNb((+x.per100.kcal || 0) * x.g / 100)} kcal · ${x.n} fois sur ${x.of} jours notés</span></div>${tog(k, !D.off[k], "compté", "pas compté")}</div>`; }));
  const jam = H.never.map(x => `<div class="smsw"><div class="grow"><b>${esc(x.l)}</b><span>0 fois sur ${H.noted} jours notés</span></div>${tog("n" + x.id, !D.off["n" + x.id], "pas proposé", "proposé")}</div>`);
  const al = s.allergies.map(id => (s.lists.allergens.find(a => a[0] === id) || [, id])[1]), av = s.avoid.map(id => (s.lists.avoid.find(a => a[0] === id) || [, id])[1]), regime = (s.lists.diets.find(d => d[0] === s.diet) || [])[1], B = smWeekBudget();
  const pro = [[haut.kcal === bas.kcal ? `${smNb(haut.kcal)} kcal par jour` : `${smNb(haut.kcal)} kcal les jours de séance · ${smNb(bas.kcal)} les jours de repos`, `au moins ${smNb(haut.p)} g de protéines par jour`],
    seances ? [`${seances === 1 ? "1 jour" : `${seances} jours`} de sport par semaine`, haut.kcal === bas.kcal ? "mêmes calories tous les jours" : "plus de glucides ces jours-là"] : null, regime && s.diet !== "tout" ? [regime, "ton régime"] : null, al.length ? [`Sans : ${al.join(", ").toLowerCase()}`, "allergie"] : null, av.length || s.avoidTxt ? [`Sans : ${[...av, s.avoidTxt].filter(Boolean).join(", ").toLowerCase()}`, "je ne mange pas"] : null,
    s.stores.length ? [s.stores.join(", "), "tes magasins"] : null, B ? [`${smEur(B)} par semaine`, "ton budget"] : null].filter(Boolean);
  const ch = (k, l, u) => `<div class="chips smpick">${l.map(v => `<button class="chip ${D[k] === v ? "on" : ""}" data-act="smDt" data-k="${k}" data-v="${v}" aria-pressed="${D[k] === v}">${v} ${u}</button>`).join("")}</div>`;
  return `${statusBanner()}${smRet()}<h1 class="smh1">Créer ma diète</h1><p class="sm mut smsub">${H.noted >= 4 ? "On part de ce que tu manges déjà (ton journal des 4 dernières semaines)." : "Ton journal est encore presque vide : je pars de repas simples, calculés sur tes objectifs."}</p>
    ${hab.length ? `<div class="card"><h2>Tes habitudes, gardées</h2>${hab.join("")}</div>` : `<div class="card"><h2>Repas simples</h2><p class="sm">${H.noted >= 4 ? "Je n'ai pas trouvé de repas qui revient souvent." : "Note tes repas quelques jours : la prochaine semaine gardera tes habitudes."} Tu pourras changer chaque repas.</p></div>`}
    ${jam.length ? `<div class="card"><h2>Ce que tu ne prends jamais</h2>${jam.join("")}</div>` : ""}
    <div class="card"><h2>Depuis ton profil</h2>${pro.map(([a, b]) => `<div class="smsw"><div class="grow"><b>${esc(a)}</b><span>${esc(b)}</span></div></div>`).join("")}${s.missing.length ? `<p class="xs smwarn">Il manque ton ${esc(s.missing.join(", "))} : ces objectifs sont des moyennes.</p>` : ""}<button class="smmore" data-act="tab" data-v="profilnut">Modifier mon profil nutrition ›</button></div>
    <div class="card"><h3>Combien de jours</h3>${ch("days", [3, 5, 7, 14], "jours")}<h3>Repas par jour</h3>${ch("meals", [3, 4, 5], "repas")}</div>
    ${D.err ? `<div class="card smst smlow" role="alert"><b>${D.err === "aliments" ? "Pas assez d'aliments" : "Je n'y arrive pas avec ces réglages"}</b><span>${D.err === "aliments" ? "La base d'aliments n'est pas encore chargée. Réessaie dans un instant." : "Tes objectifs ne rentrent pas avec les aliments permis. Essaie un repas de plus par jour, ou allège « je ne mange pas »."}</span></div>` : ""}
    <button class="smbig" data-act="smBuild" ${D.busy ? "disabled" : ""}>${D.busy ? `<span class="spin"></span> Je prépare ta semaine…` : "Créer ma semaine"}</button>${P0 ? `<p class="xs mut smnote">Ta semaine actuelle sera remplacée. Tu pourras annuler juste après.</p>` : ""}`;
}
function smBuild() {
  const D = S.dt, H = clone(D.H), P0 = smPlan(); H.keep = H.keep.filter((x, i) => !D.off["k" + i]); H.daily = H.daily.filter((x, i) => !D.off["d" + i]);
  const non = new Set(D.H.never.filter(x => !D.off["n" + x.id]).map(x => x.id)), fam = PN().avoid.filter(g => non.has(g.id)), dates = smDates(D.days);
  const ctx = smCtx(null, { dates, meals: D.meals, habits: H, no: (a, b, f) => { const w = smNo(a, b, f); if (w) return w; const g = fam.find(f => pnHit(pnNorm(a), f.w, f.x) || pnHit(pnNorm(b), f.w, f.x)); return g ? g.l : null; } });
  const r = mtBuild(ctx); if (!r.plan) { D.err = r.why; D.busy = false; render(); return; }
  const P = { days: r.plan.days.map((d, i) => Object.assign(d, { date: dates[i] })), created: Date.now(), title: "Ma semaine", src: "moteur" }; if (P0 && smListed(P0)) P.shop = P0.shop || Date.now();
  smUndoable(["mealplan", "shoplist"], "", () => { smSave(P); smPropage(P, P0 ? P0 : { days: [] }); return "Ta semaine est prête"; });
  S.dt = null; S.bg = null; S.smOpen = {}; S.tab = "fridge"; S.kTab = "plan"; window.scrollTo(0, 0); render();
}

// ---------- remplacer un repas ----------
function smManque(x) { return x.p >= 1 ? `Un repas ne compte plus ce jour-là : il te manque ${smNb(x.p)} g de protéines. Ces idées ne font pas baisser ta journée.` : "Ta journée est déjà loin de ton objectif de calories. Ces idées ne l'éloignent pas plus."; }
function smRepSheet() {
  const R = S.smRep, P = smPlan(), m = P && P.days[R.di] && P.days[R.di].meals[R.mi]; if (!m) return ""; const X = smCtx(P), nc = new Set(mtCost(P, X).unknown);
  if (!R.l) { const l0 = mtOptions(P, R.di, R.mi, X); R.manque = l0.manque; R.l = l0.slice(0, 12); } const l = R.l.slice(0, R.all ? 12 : 5);
  const sur = o => ![...o.meal.ingredients, ...m.ingredients].some(i => nc.has(i.name) || mtBuy(i.name, 1e6, X) == null);
  return `<div class="row between"><h2>Remplacer ce repas</h2><button class="sec small" data-act="closeSheet">Fermer</button></div><p class="sm mut" style="margin-top:0">${esc(P.days[R.di].day)} · ${esc(mealSlot(m.meal).toLowerCase())} · ${esc(m.name)}. ${R.manque ? esc(smManque(R.manque)) : "Ces idées gardent tes objectifs du jour."}</p>
    ${l.map((o, i) => { const c = o.meal.ingredients.filter(g => X.have(g.name) > 0).length, dt = pnDoute(pnJuge(o.meal)), d = Math.round(o.cost * 100) / 100; return `<button class="smopt" data-act="smRep" data-v="${i}"><span class="smi" aria-hidden="true">${smEmoji(o.meal)}</span><span class="smt"><b>${esc(o.meal.name)}</b><span>${smNb(o.meal.kcal)} kcal · ${smNb(o.meal.p)} g de protéines${o.meal.rid ? " · ta recette" : ""}${c ? ` · ${c} sur ${o.meal.ingredients.length} chez toi` : ""}</span>${dt ? `<span>${esc(dt)}</span>` : ""}</span>${sur(o) && Math.abs(d) >= 0.05 ? `<b class="${d < 0 ? "smgood" : "mut"}">${d < 0 ? "−" : "+"}${smEur(Math.abs(d))}</b>` : ""}</button>`; }).join("") || `<p class="sm">Je n'ai pas d'autre idée qui garde tes objectifs ce jour-là.</p>`}
    ${R.l.length > 5 && !R.all ? `<button class="smmore" data-act="smRepAll">Voir plus d'idées</button>` : ""}
    <button class="sec" style="width:100%;margin-top:10px" data-act="smOther" data-d="${R.di}" data-m="${R.mi}">${P.days[R.di].date <= todayKey() ? "J'ai mangé autre chose" : "Je mange autre chose ce jour-là"}</button>`;
}
function smChange(P0, P1, msg) { smUndoable(["mealplan", "shoplist"], msg, () => { smSave(P1); smPropage(P1, P0); }); S.bg = null; }

Object.assign(RECIPE_ACT, {
  smGo: el => { if (el.dataset.v === "diete") S.dt = null; if (el.dataset.v === "budget") { S.bg = null; S.bgAll = false; } smGoto(el.dataset.v); },
  smBack: () => { S.tab = S.smFrom && !["budget", "diete"].includes(S.smFrom) ? S.smFrom : "fridge"; if (S.tab === "fridge") S.kTab = "plan"; S.smFrom = null; S.bg = null; window.scrollTo(0, 0); render(); },
  smPrix: () => { S.tab = "fridge"; S.kTab = "courses"; S.czFold = Object.assign(S.czFold || {}, { budget: true }); window.scrollTo(0, 0); render(); },
  smBgStep: el => { if (!S.bg) return; smBgSet(S.bg.v + +el.dataset.v); const r = $("#bgR"); if (r) r.value = S.bg.v; },
  smBgAll: () => { S.bgAll = true; const P = smPlan(), r = $("#bgres"); if (r) r.innerHTML = smBgResHTML(P); },
  smBgKeep: () => { const P = smPlan(), B = S.bg; if (!P || !B || !B.res) return; const Q = Object.assign({}, B.res.plan, { rec: P.rec, title: P.title });
    smUndoable(["mealplan", "shoplist", "prices", "profile"], "", () => { const w = Math.round(B.v * 7 / P.days.length); const d = clone(priceDoc()); d.items = d.items || {}; d.week = w; Store.set("prices", d);
      try { pnSave({ budget: { amount: w, per: "semaine", cur: smCur() } }); } catch (e) {} if (B.res.changes.length) { smSave(Q); smPropage(Q, P); } return B.res.changes.length ? "Budget gardé, semaine mise à jour" : "Budget gardé"; });
    S.bg = null; S.tab = "fridge"; S.kTab = "plan"; S.smFrom = null; window.scrollTo(0, 0); render(); },
  smTog: el => { const D = S.dt; if (!D) return; D.off[el.dataset.v] = !D.off[el.dataset.v]; D.err = null; render(); },
  smDt: el => { const D = S.dt; if (!D) return; D[el.dataset.k] = +el.dataset.v; D.err = null; render(); },
  smBuild: () => { if (!S.dt || S.dt.busy) return; S.dt.busy = true; S.dt.err = null; render(); setTimeout(() => { try { smBuild(); } catch (e) { if (S.dt) { S.dt.busy = false; S.dt.err = "cible"; } render(); } }, 30); },
  smAgain: () => { const P0 = smPlan(); if (!P0) return; const P = clone(P0), t = todayKey(); delete P.rec; delete P.shop; delete P.une; P.days.forEach((d, i) => { d.date = addDays(t, i); d.day = smJour(d.date); d.meals.forEach(m => { delete m.other; }); }); P.created = Date.now(); smChange(P0, P, "Semaine reprise à partir d'aujourd'hui"); render(); },
  smShop: () => { const P = smPlan(); if (!P) return; const ings = smIngs(P); P.shop = Date.now(); let n = 0; const sk = smSkip(P), non = [...new Set(P.days.flatMap((d, di) => d.meals.filter((m, mi) => !sk(di, mi) && smAllergie(m)).map(m => m.name)))];
    if (typeof shopSync === "function") { (P.une || []).forEach(c => shopSync(c, "", [])); delete P.une; const r = shopSync("plan", smLabel(P), smWant(P)); n = smNoms(r && r.added).length + smNoms(r && r.changed).length; } else { saveShop(d => { d.items = d.items.filter(i => i.done || i.src !== "plan"); }); n = shopAddMissing(ings, "plan"); }
    smSave(P); toast((n ? (n === 1 ? "1 article sur ta liste" : `${n} articles sur ta liste`) : "Tout est déjà chez toi, ou sur ta liste") + (non.length ? non.length === 1 ? `. Pas ajouté, à cause de tes allergies : ${non[0]}` : `. Pas ajoutés, à cause de tes allergies : ${non.length} repas` : "")); S.kTab = "courses"; S.tab = "fridge"; window.scrollTo(0, 0); render(); },
  // « Mangé ? » : noté au jour du repas (avant : toujours aujourd'hui), ingrédients retirés du frigo une seule fois, 6 s pour annuler
  mpEat: el => { const P = smPlan(), di = +el.dataset.d, mi = +el.dataset.m; if (!P || !P.days[di] || !P.days[di].meals[mi]) return; const k = P.days[di].date <= todayKey() ? P.days[di].date : todayKey(); if (smNoted(P, di, mi)) { toast("Déjà noté dans ton journal"); render(); return; }
    const fin = smDoublon(k); smUndoable(["d-" + k, "fridge", "fridgelog", "shoplist", "batch"], "", () => { const r = smEat(P, di, mi), q = k === todayKey() ? "Noté aujourd'hui" : `Noté ${smJour(k).toLowerCase()}`; if (r && r.prep) return `${q} · pris dans tes préparations`; return (r && r.out ? (r.out === 1 ? `${q} · 1 ingrédient retiré du frigo` : `${q} · ${r.out} ingrédients retirés du frigo`) : q) + smNonTxt(r ? r.non : []); }); fin(); render(); },
  smRepOpen: el => { S.smRep = { di: +el.dataset.d, mi: +el.dataset.m }; openSheet(smRepSheet); },
  smRepAll: () => { S.smRep.all = true; renderSheet(); },
  smRep: el => { const R = S.smRep, P0 = smPlan(), o = R && R.l && R.l[+el.dataset.v]; if (!o || !P0) return; closeSheet(); smChange(P0, Object.assign(mtReplace(P0, R.di, R.mi, o.meal), { rec: P0.rec }), "Repas remplacé"); render(); },
  smOther: el => { const P0 = smPlan(), di = +el.dataset.d, mi = +el.dataset.m; if (!P0 || !P0.days[di]) return; const P = clone(P0), m = P.days[di].meals[mi], on = !m.other; if (on) m.other = 1; else delete m.other; closeSheet();
    smUndoable(["mealplan", "shoplist"], on ? "Repas retiré de ta semaine" : "Repas remis", () => { smSave(P); smPropage(P, P0); }); S.bg = null;
    if (S.tab === "recette") { S.tab = "fridge"; S.kTab = "plan"; } render(); if (on && P.days[di].date === todayKey() && ACT.openAdd) { S.day = todayKey(); ACT.openAdd({ dataset: { v: mealSlot(m.meal) } }); } },
  smUndo: () => { $$(".htoast").forEach(x => x.remove()); clearTimeout(_smUT); const u = _smU; _smU = null; if (!u) return; const M = u.find(x => x[0] === "mealplan"), c = Store.get("mealplan", null) || {}, J = M && [c.days, M[1].days, M[2] && M[2].days].every(Array.isArray) ? smDefait(c.days, M[1].days, M[2].days) : null;
    fgBack0(u); if (J) Store.set("mealplan", Object.assign(clone(Store.get("mealplan", {})), { days: J })); S.bg = null; S.smFlash = null; render(); toast("Annulé"); }
});
