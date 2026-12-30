// ===================== CUISINE : plan de repas, idées, besoins, ajustement hebdo =====================
// ---- Repères officiels EFSA (Dietary Reference Values, summary report 2017, tableaux 2, 5 et 9 — homme adulte) ----
const DRV_MALE = [
  // [clé, nom, unité, valeur, type (PRI = apport de référence, AI = apport satisfaisant), sources alimentaires]
  ["calcium", "Calcium", "mg", 950, "PRI (≥ 25 ans)", "laitages, fromage, eaux minérales calciques, tofu, amandes"],
  ["iron", "Fer", "mg", 11, "PRI", "viande rouge, boudin, lentilles, pois chiches, épinards + vitamine C"],
  ["magnesium", "Magnésium", "mg", 350, "AI", "oléagineux, chocolat noir, céréales complètes, légumineuses"],
  ["potassium", "Potassium", "mg", 3500, "AI", "pommes de terre, bananes, légumineuses, tomates, yaourt"],
  ["zinc", "Zinc", "mg", 11.7, "PRI (phytates moyens)", "bœuf, œufs, fromage, graines de courge"],
  ["selenium", "Sélénium", "µg", 70, "AI", "noix du Brésil, thon, œufs, viande"],
  ["iodine", "Iode", "µg", 150, "AI", "sel iodé, laitages, œufs, poisson"],
  ["copper", "Cuivre", "mg", 1.6, "AI", "abats, cacao, noix, légumineuses"],
  ["phosphorus", "Phosphore", "mg", 550, "AI", "viande, laitages, œufs, céréales"],
  ["vitA", "Vitamine A", "µg", 750, "PRI", "carotte, patate douce, épinards, œufs, foie"],
  ["vitD", "Vitamine D", "µg", 15, "AI (peu de soleil)", "saumon, sardine, œufs, soleil ; souvent complément en hiver"],
  ["vitE", "Vitamine E", "mg", 13, "AI", "huile de tournesol, amandes, noisettes"],
  ["vitK", "Vitamine K", "µg", 70, "AI", "légumes verts (brocoli, épinards), salade"],
  ["vitC", "Vitamine C", "mg", 110, "PRI", "poivron, kiwi, agrumes, brocoli"],
  ["thiamin", "Vitamine B1", "mg", null, "PRI 0,1 mg/MJ", "porc, céréales complètes, légumineuses"],
  ["vitB2", "Vitamine B2", "mg", 1.6, "PRI", "laitages, œufs, viande"],
  ["niacin", "Vitamine B3", "mg", null, "PRI 1,6 mg/MJ", "volaille, thon, cacahuètes"],
  ["pantothenic", "Vitamine B5", "mg", 5, "AI", "presque tous les aliments"],
  ["vitB6", "Vitamine B6", "mg", 1.7, "PRI", "volaille, banane, pommes de terre, pois chiches"],
  ["biotin", "Vitamine B8", "µg", 40, "AI", "œufs, oléagineux"],
  ["folate", "Folates (B9)", "µg", 330, "PRI (DFE)", "légumes verts, lentilles, pois chiches"],
  ["vitB12", "Vitamine B12", "µg", 4, "AI", "viande, œufs, laitages, poisson"],
  ["choline", "Choline", "mg", 400, "AI", "œufs (≈ 150 mg/œuf), viande, soja"],
  ["omega3", "Oméga-3 EPA + DHA", "mg", 250, "AI", "saumon, sardine, maquereau ; complément d'huile de poisson"],
];
function drvValue(d, kcal) { if (d[3] != null) return d[3]; const mj = (kcal || 2500) * 0.004184; return d[0] === "thiamin" ? r1(0.1 * mj) : r1(1.6 * mj); }
// ---- objectif du lundi : proposé au bilan, jamais changé tout seul (lot L4, décision de Vuthy du 18/12) ----
// « adjust » = l'objectif accepté { week, kcal, tdee, prev, slope, hist } : il ne change que par « Accepter » ou « Garder »
// (weekReviewAnswer). Jusqu'au 18/12 il était recalculé et écrit tout seul chaque lundi : la valeur déjà écrite reste celle affichée.
function weekKey(d = new Date()) { const t = new Date(d); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return dateKey(t); }
const ADJ_MIN = 50; // moins de 50 kcal d'écart : « on garde », pas de question (choix à valider V190)
const kcalFloor = p => p.sex === "f" ? 1200 : 1500; // repère minimum : avertissement, jamais un blocage (décision du 18/12 ; valeurs à valider V191)
// appelé par targets() (core.js) quand la dépense adaptative est connue et que les propositions du lundi sont activées : ne fait que lire
function weeklyAdjust(tdee, factor, ad, formula) {
  const A = Store.get("adjust", {}) || {};
  if (A.kcal) return { kcal: A.kcal, source: `ton objectif, d'après tes vraies données : il ne change qu'avec ton accord, au bilan du lundi` };
  return { kcal: (formula || tdee) * (1 + factor), source: "formule de départ (Mifflin-St Jeor × activité) : le bilan du lundi te propose un objectif d'après tes vraies données" };
}
// objectif proposé cette semaine, ou null (déjà répondu, écart trop petit, pas assez de données, réglage coupé, objectif à la main).
// Dépense arrêtée au dimanche : le chiffre proposé ne bouge pas de la semaine. Même calcul que targets() (core.js).
function adjProposal() {
  const p = profile(); if (p.manualKcal || p.autoAdjust === false) return null;
  const wk = weekKey(), A = Store.get("adjust", {}) || {}, seen = Store.get("checkinSeen", {}) || {};
  if (A.week === wk || (seen.week === wk && seen.ans)) return null;
  const ad = adaptiveTDEE(addDays(wk, -1)); if (!ad.ok) return null;
  const G = GOALS[p.goal] || GOALS.maintien, formula = bmr(p, latestWeight()) * p.activity;
  const tdee = Math.min(formula * 1.25, Math.max(formula * 0.75, ad.tdee)), kcal = r0(tdee * (1 + G.factor)), cur = targets().kcal;
  if (Math.abs(kcal - cur) < ADJ_MIN) return null;
  const pct = Math.round(G.factor * 100), floor = kcalFloor(p);
  return { kcal, cur, diff: kcal - cur, tdee: r0(tdee), slope: Math.round(ad.slopeWeek * 100) / 100, days: ad.days, weighs: ad.weighs, pct, low: kcal < floor ? floor : 0,
    why: `Tu dépenses ≈ ${r0(tdee)} kcal par jour d'après ${ad.days} j de repas et ${ad.weighs} pesées${pct ? `, ${pct > 0 ? "+" : "−"} ${Math.abs(pct)} % pour ton objectif` : ""}.${typeof nutCfg === "function" && nutCfg().on ? " C'est ta moyenne : les jours d'entraînement et de repos gardent leur écart." : ""}` };
}
// réponse au bilan : "ok" (Accepter), "keep" (Garder), "close" (✕ : pas de réponse, rien ne change, carte cachée jusqu'à lundi prochain)
function weekReviewAnswer(a) {
  const wk = weekKey(), P = a === "close" ? null : adjProposal(), A = Store.get("adjust", {}) || {};
  if (a === "ok" && !P) return false;
  if (a === "ok") Store.set("adjust", { week: wk, kcal: P.kcal, tdee: P.tdee, prev: P.cur, slope: P.slope, hist: [...(A.hist || []), ...(A.kcal ? [[A.week, A.kcal]] : [])].slice(-12) });
  // « Garder N kcal » sans objectif accepté (formule de départ) : N est gardé tel quel, il ne suit plus la formule
  if (a === "keep" && P && !A.kcal) Store.set("adjust", { week: wk, kcal: P.cur, tdee: P.tdee, prev: null, slope: P.slope, hist: A.hist || [] });
  Store.set("checkinSeen", a === "close" ? { week: wk } : { week: wk, ans: a === "ok" ? "ok" : "keep" });
  return true;
}
// ---- vue Cuisine ----
function viewKitchen() {
  const k = S.kTab || "frigo";
  const tabs = `<div class="ktabs">${[["frigo", "🧊", "Frigo"], ["plan", "📅", "Plan de repas"], ["idees", "💡", "Idées recettes"], ["besoins", "📊", "Mes besoins"]].map(([v, ic, l]) => `<button class="ktab ${k === v ? "on" : ""}" data-act="kTab" data-v="${v}"><span>${ic}</span>${l}</button>`).join("")}</div>`;
  if (k === "frigo") return statusBanner() + tabs + viewFridge().replace(statusBanner(), "").replace(/<div class="row between"><h1>Mon frigo<\/h1>[\s\S]*?<\/div>/, "");
  const body = k === "plan" ? mealPlanHTML() : k === "idees" ? ideasHTML() : needsHTML();
  return `${statusBanner()}${tabs}${body}`;
}
// ---- plan de repas (IA) ----
function mealPlanHTML() {
  const P = mealPlan(); const o = S.mpOpt || (S.mpOpt = { days: 5, meals: 4, batch: true, time: 30, likes: "" });
  const T = tDay(todayKey()); // objectifs du jour affichés (séance ou repos)
  const form = `<div class="card"><h2>Plan de repas</h2><p class="sm mut">Construit sur tes cibles (${T.kcal} kcal · P ${T.p} g · G ${T.c} g · L ${T.f} g), ton frigo, tes magasins et ton matériel de cuisine.</p>
    <h3>Nombre de jours</h3><div class="chips">${[3, 5, 7].map(n => `<button class="chip ${o.days === n ? "on" : ""}" data-act="mpSet" data-k="days" data-v="${n}">${n} jours</button>`).join("")}</div>
    <h3>Repas par jour</h3><div class="chips">${[3, 4, 5].map(n => `<button class="chip ${o.meals === n ? "on" : ""}" data-act="mpSet" data-k="meals" data-v="${n}">${n}</button>`).join("")}</div>
    <h3>Temps de cuisine max par repas</h3><div class="chips">${[15, 30, 45].map(n => `<button class="chip ${o.time === n ? "on" : ""}" data-act="mpSet" data-k="time" data-v="${n}">${n} min</button>`).join("")}<button class="chip ${o.batch ? "on" : ""}" data-act="mpBatch">Batch cooking</button></div>
    <h3>Envies / à éviter (facultatif)</h3><input id="mpLikes" value="${esc(o.likes || "")}" placeholder="ex : plats espagnols, pas de champignons, budget serré…">
    <button style="width:100%;margin-top:10px" data-act="mpGo" ${S.busy.mp ? "disabled" : ""}>${S.busy.mp ? '<span class="spin"></span> Je prépare ton plan… (≈ 30 s)' : P ? "Refaire un plan" : "Créer mon plan"}</button></div>`;
  if (!P) return form;
  const today = (new Date().getDay() + 6) % 7;
  const days = P.days.map((d, di) => { const tot = d.meals.reduce((t, m) => ({ kcal: t.kcal + (+m.kcal || 0), p: t.p + (+m.p || 0) }), { kcal: 0, p: 0 });
    return `<details class="card" ${di === 0 ? "open" : ""}><summary><b>${esc(d.day)}</b> <span class="xs mut">· ${r0(tot.kcal)} kcal · P ${r0(tot.p)} g</span></summary>
      ${d.meals.map((m, mi) => `<div class="entry" style="align-items:flex-start">${dishImg(m.name, { desc: m.photo_en, ings: (m.ingredients || []).map(i => i.name) })}<div class="grow"><div class="xs mut">${esc(m.meal || "")}${m.prep_min ? ` · ${esc(m.prep_min)} min` : ""}</div><div class="b sm">${esc(m.name)}</div>
        <div class="xs mut">${r0(m.kcal)} kcal · P ${r0(m.p)} · G ${r0(m.c)} · L ${r0(m.f)}</div><div class="xs">${(m.ingredients || []).map(i => `${esc(i.name)} ${r0(i.g)} g`).join(" · ")}</div>
        ${m.steps ? `<details><summary class="xs" style="color:var(--acc)">Recette</summary><div class="xs" style="white-space:pre-wrap">${esc(m.steps)}</div></details>` : ""}</div>
        <button class="small sec" data-act="mpEat" data-d="${di}" data-m="${mi}">Mangé</button></div>`).join("")}</details>`; }).join("");
  const shop = (P.shopping || []).map(s => `<h3>${esc(s.aisle)}</h3>${(s.items || []).map(i => `<label class="row" style="gap:8px"><input type="checkbox" style="width:18px;height:18px"><span class="sm">${esc(i.name)} <span class="mut">${esc(i.qty || "")}</span></span></label>`).join("")}`).join("");
  return `${days}<div class="card"><h2>🛒 Liste de courses</h2>${shop || `<p class="mut sm">—</p>`}</div>${P.batch ? `<div class="card"><h2>🍱 Batch cooking</h2><div class="sm" style="white-space:pre-wrap">${esc(P.batch)}</div></div>` : ""}${form}`;
}
// plan reçu ou gardé : seulement des jours avec des repas nommés (une réponse incomplète bloquait l'écran, 24/12)
function mpClean(P) {
  const ok = x => !!x && typeof x === "object" && !Array.isArray(x), arr = (v, f) => (Array.isArray(v) ? v : []).filter(ok).filter(f || (() => true)), nm = x => typeof x.name === "string" && x.name.trim(), n = v => v == null || v === "" || !isFinite(v) ? null : Math.min(1e5, Math.max(0, +v)); // absent = inconnu (null), pas 0
  if (!ok(P)) return null;
  const days = arr(P.days).map((d, i) => Object.assign({}, d, { day: typeof d.day === "string" ? d.day : "Jour " + (i + 1), meals: arr(d.meals, nm).map(m => Object.assign({}, m, { kcal: n(m.kcal), p: n(m.p), c: n(m.c), f: n(m.f), ingredients: arr(m.ingredients, nm).map(x => Object.assign({}, x, { g: n(x.g) || 0 })) })) })).filter(d => d.meals.length);
  return days.length ? Object.assign({}, P, { days, shopping: arr(P.shopping).map(s => Object.assign({}, s, { items: arr(s.items, nm) })).filter(s => s.items.length) }) : null;
}
const mealPlan = () => mpClean(Store.get("mealplan", null));
async function mealPlanGo() {
  const o = S.mpOpt; o.likes = $("#mpLikes")?.value || ""; const T = tDay(todayKey()), jj = Array.from({ length: o.days }, (_, i) => addDays(todayKey(), i)), TT = jj.map(tDay), memes = TT.every(x => x.kcal === T.kcal);
  const noms = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"], nomJ = k => noms[parseKey(k).getDay()];
  S.busy.mp = true; render();
  try {
    const res = mpClean(await aiJSON(`${iaCtx("cuisine")}
Crée un PLAN DE REPAS de ${o.days} jours, ${o.meals} repas par jour, qui atteint chaque jour ≈ ${T.kcal} kcal (±5 %), protéines ≥ ${T.p} g, glucides ≈ ${T.c} g, lipides ≈ ${T.f} g, fibres ≥ ${FIB_GOAL} g${memes ? "" : ` ; ces chiffres sont ceux du 1er jour, les autres jours : ${TT.map((x, i) => `${nomJ(jj[i])} ≈ ${x.kcal} kcal et ${x.c} g de glucides`).join(", ")} (mêmes protéines)`}. Les jours s'appellent, dans l'ordre : ${jj.map(nomJ).join(", ")}. Mets aussi des légumes chaque jour (soupes, veloutés, poêlées de surgelés, sauces mixées).
Temps de cuisine max ${o.time} min par repas. ${o.batch ? "Organise-le en BATCH COOKING : 1 ou 2 sessions de cuisine (dimanche/mercredi) et des restes réutilisés." : ""} Utilise en priorité ce qui est déjà à la maison : ${fridgeText() || "inconnu"}. Produits faciles à trouver ${iaMagasins() ? "chez " + iaMagasins() : "en supermarché"}. ${o.likes ? "Contraintes : " + iaTxt(o.likes, 300) + "." : ""}
Valeurs nutritionnelles réalistes (tables Ciqual/USDA), ingrédients pesés CRUS en grammes.
Réponds UNIQUEMENT en JSON : {"days":[{"day":"Lundi","meals":[{"meal":"Petit-déjeuner","name":"...","kcal":0,"p":0,"c":0,"f":0,"prep_min":10,"photo_en":"short English visual description of the finished dish (main ingredients, plating)","ingredients":[{"name":"flocons d'avoine","g":80}],"steps":"1. ... 2. ... (temps, feu/four °C)"}]}],"shopping":[{"aisle":"Viandes","items":[{"name":"blanc de poulet","qty":"1,2 kg"}]}],"batch":"plan de la session batch cooking, étape par étape"}`));
    if (!res) throw { message: "plan vide" };
    Store.set("mealplan", Object.assign(res, { created: Date.now(), opt: clone(o) }));
  } catch (e) { toast(aiErr(e)); }
  S.busy.mp = false; render();
}
// ---- idées de recettes (IA) ----
const IDEA_CATS = [["breakfast", "🥣 Petit-déj protéiné"], ["fast", "⚡ Prêt en 15 min"], ["batch", "🍱 Batch pour 4 jours"], ["veg", "🥦 Légumes sans effort"], ["sweet", "🍫 Dessert protéiné"], ["spain", "🇪🇸 Plats espagnols healthy"], ["cheap", "💶 Petit budget"], ["fridge", "🧊 Avec mon frigo"]];
function ideasHTML() {
  return `<div class="card"><h2>Idées de recettes</h2><p class="sm mut">Recettes « mode chef » adaptées à tes macros, ton matériel et tes goûts.</p>
    <div class="chips">${IDEA_CATS.map(([k, l]) => `<button class="chip ${S.ideaCat === k ? "on" : ""}" data-act="ideaGo" data-v="${k}" ${S.busy.idea ? "disabled" : ""}>${l}</button>`).join("")}</div>
    ${S.busy.idea ? `<p class="sm"><span class="spin"></span> Le chef réfléchit…</p>` : ""}${S.aiOut.idea ? `<div class="ai-out">${aiRich(S.aiOut.idea)}</div>${ideaNon(S.aiOut.idea)}<button class="sec small" data-act="ideaSave">Garder ces idées</button>` : ""}</div>
    ${(Store.get("notes", { items: [] }).items || []).length ? `<div class="card"><h2>Idées gardées</h2>${Store.get("notes").items.map(n => `<details><summary class="sm">${fmtDay(dateKey(new Date(n.t)))} — ${esc((n.text.split("\n").find(l => l.trim()) || "").replace(/^\s*🍽\uFE0F?\s*/u, "").split("|")[0])}</summary><div class="ai-out xs">${aiRich(n.text)}</div><button class="danger small" data-act="ideaDel" data-v="${esc(n.id)}">Supprimer</button></details>`).join("")}</div>` : ""}`;
}
// idée reçue qui contient quand même un aliment interdit par le profil : dit tout de suite, avant de la garder
function ideaNon(txt) { return S.busy.idea ? "" : parseIdeaDishes({ id: "x", text: txt }).map(r => [r, pnJuge(r)]).filter(([, J]) => J.etat === "interdit").map(([r, J]) => `<p class="sm smwarn">⚠️ ${esc(`${r.name} : ${pnRaison(J)}`)}</p>`).join(""); }
async function ideaGo(cat) {
  const T = tDay(S.day || todayKey()); const L = Object.fromEntries(IDEA_CATS)[cat]; // objectifs du jour (séance ou repos), pas la moyenne
  S.ideaCat = cat; S.busy.idea = true; S.aiOut.idea = ""; render();
  try { await aiText(`${iaCtx("cuisine")}\nPropose 3 recettes différentes, catégorie : « ${L} »${cat === "fridge" ? " avec ce qu'il y a à la maison : " + (fridgeText() || "inconnu") : ""}. Une portion doit tenir dans les cibles (par repas ≈ ${r0(T.kcal / 4)} kcal et ≥ ${r0(T.p / 4)} g de protéines, sauf dessert ≈ 250 kcal / 20 g). ${CHEF_RULES}`, t => { S.aiOut.idea = t; }); }
  catch (e) { toast(aiErr(e)); }
  S.busy.idea = false; render();
}
// ---- besoins journaliers ----
function needsHTML() {
  const T = tDay(S.day || todayKey()); const p = profile(); const w = r1(T.weight); const t = dayTotals(S.day || todayKey());
  const row = (l, cur, goal, u, note) => { const pct = goal ? Math.min(100, cur / goal * 100) : 0; return `<div style="margin:8px 0"><div class="row between sm"><span><b>${l}</b> <span class="xs mut">${note || ""}</span></span><span>${cur != null ? r0(cur) + " / " : ""}${goal} ${u}</span></div>${cur != null ? `<div class="bar"><i style="width:${pct}%;background:${pct >= 100 ? "#16a34a" : "var(--acc)"}"></i></div>` : ""}</div>`; };
  const A = Store.get("adjust", null);
  return `<div class="card"><h2>Tes besoins du jour</h2>
    ${row("Énergie", t.kcal, T.kcal, "kcal", `· ${T.source}`)}
    ${row("Protéines", t.p, T.p, "g", `· ${esc(p.protPerKg)} g/kg × ${esc(w)} kg`)}
    ${row("Glucides", t.c, T.c, "g", "· le reste de l'énergie")}
    ${row("Lipides", t.f, T.f, "g", `· ≥ 20 % des kcal`)}
    ${row("Fibres", t.fib, FIB_GOAL, "g", "· EFSA ≥ 25 g, visé 30 g")}
    ${row("Eau", null, 2.5, "L", "· EFSA, boissons + aliments")}
    <details style="margin-top:8px"><summary class="xs" style="color:var(--acc)">D'où viennent ces chiffres ?</summary><ul class="xs">
      <li><b>Protéines</b> : chez les pratiquants de musculation, le gain de masse maigre plafonne autour de 1,6 g/kg/j (méta-analyse de Morton et al. 2018, Br J Sports Med), avec une marge jusqu'à 2,2 g/kg. Tu es à ${esc(p.protPerKg)} g/kg (réglable dans Réglages › Nutrition).</li>
      <li><b>Lipides</b> : EFSA 20-35 % de l'énergie ; je garde au moins ${esc(p.fatPerKg)} g/kg pour les hormones.</li>
      <li><b>Glucides</b> : EFSA 45-60 % de l'énergie ; ici c'est le reste une fois protéines et lipides placés, pour alimenter l'entraînement.</li>
      <li><b>Énergie</b> : Mifflin-St Jeor × activité, puis corrigée par tes vraies données (apports + évolution du poids).</li></ul></details></div>
    <div class="card"><h2>Objectif du lundi</h2>
      <label class="row" style="gap:10px"><input type="checkbox" data-act="autoAdj" ${p.autoAdjust !== false ? "checked" : ""} style="width:22px;height:22px"><span class="sm">Me proposer un nouvel objectif chaque lundi</span></label>
      ${A ? `<p class="sm">Depuis la semaine du ${fmtDay(A.week)} : <b>${esc(A.kcal)} kcal/j</b>${A.prev ? ` (avant : ${esc(A.prev)})` : ""}. Dépense réelle estimée ≈ ${esc(A.tdee)} kcal${A.slope != null ? `, poids ${A.slope >= 0 ? "+" : ""}${esc(A.slope)} kg/sem` : ""}.</p>` : `<p class="sm mut">Il faut environ 10 jours de repas notés et 4 pesées pour un premier objectif proposé. En attendant, j'utilise la formule.</p>`}
      <p class="xs mut">Ta vraie dépense = ce que tu manges − (variation de poids × 7 700 kcal/kg). Chaque lundi, le bilan de la semaine te propose un objectif : il ne change que si tu touches « Accepter ».</p></div>
    <div class="card"><h2>Vitamines et minéraux</h2><p class="xs mut">Repères officiels EFSA pour un homme adulte (PRI = couvre 97,5 % des gens ; AI = apport jugé suffisant). Barre = ce que tu as mangé ${(S.day || todayKey()) === todayKey() ? "aujourd'hui" : "ce jour-là"} (aliments dont la composition est connue).</p>
      ${DRV_MALE.map(d => { const v = drvValue(d, T.kcal); const cur = t.micro?.[d[0]]; return `<div style="margin:7px 0"><div class="row between sm"><span><b>${d[1]}</b> <span class="xs mut">${d[4]}</span></span><span>${cur != null ? r1(cur) + " / " : ""}${v} ${d[2]}</span></div>${cur != null ? `<div class="bar"><i style="width:${Math.min(100, cur / v * 100)}%;background:${cur >= v ? "#16a34a" : "var(--acc)"}"></i></div>` : ""}<div class="xs mut">${d[5]}</div></div>`; }).join("")}
      <p class="xs mut">Source : EFSA, Dietary Reference Values for nutrients — Summary report (2017, mis à jour), tableaux 2, 5 et 9. Sodium : l'OMS recommande moins de 5 g de sel/jour.</p></div>`;
}
const NUT_ACT = {
  labelSave: () => labelSaveWeb(), // scanner, produit inconnu : « Enregistrer » l'étiquette saisie à la main (scanner.js, lot L0)
  kTab: el => { if (typeof czGoTab === "function") return czGoTab(el.dataset.v); S.kTab = el.dataset.v; render(); },
  mpSet: el => { S.mpOpt.likes = $("#mpLikes")?.value || S.mpOpt.likes; S.mpOpt[el.dataset.k] = +el.dataset.v; render(); },
  mpBatch: () => { S.mpOpt.likes = $("#mpLikes")?.value || S.mpOpt.likes; S.mpOpt.batch = !S.mpOpt.batch; render(); },
  mpGo: () => mealPlanGo(),
  // mpEat (« Mangé ? » de la semaine) : semaine.js
  ideaGo: el => ideaGo(el.dataset.v),
  ideaSave: () => { const doc = clone(Store.get("notes", { items: [] })); doc.items = doc.items || []; doc.items.unshift({ id: uid(), t: Date.now(), text: S.aiOut.idea }); Store.set("notes", doc); toast("Idées gardées ✓"); },
  ideaDel: el => { const doc = clone(Store.get("notes", { items: [] })); doc.items = (doc.items || []).filter(n => n.id !== el.dataset.v); Store.set("notes", doc); },
  autoAdj: el => { const pr = clone(Store.get("profile", {})); pr.autoAdjust = el.checked; Store.set("profile", pr); },
};
// ===================== CHECK-IN DE LA SEMAINE =====================
// Poids de la semaine = moyenne des pesées du lundi au dimanche (jusqu'à 7), plus fiable qu'une seule pesée.
function weekWeights(ws0) { const w = []; for (let i = 0; i < 7; i++) { const v = day(addDays(ws0, i)).weight; if (v) w.push(+v); } return { n: w.length, avg: w.length ? r1(w.reduce((a, b) => a + b, 0) / w.length) : null }; }
function weekIntake(ws0) { const k = []; for (let i = 0; i < 7; i++) { const x = addDays(ws0, i); const t = dayTotals(x); if (t.kcal >= 800 && !day(x).incomplete) k.push(t.kcal); } return { n: k.length, avg: k.length ? r0(k.reduce((a, b) => a + b, 0) / k.length) : null }; }
// Bilan de la semaine : une carte courte et neutre, 3 lignes (poids tendance, apport moyen, objectif + pourquoi).
function weekReview() {
  const cur = weekKey(), last = addDays(cur, -7);
  const w1 = weightTrendAt(addDays(cur, -1)).trend, w0 = weightTrendAt(addDays(last, -1)).trend, n = weekWeights(last).n;
  const I = weekIntake(last), T = targets(), A = Store.get("adjust", {}) || {}, ad = adaptiveTDEE(), G = GOALS[profile().goal];
  const diff = A.prev && A.kcal && A.week === cur ? A.kcal - A.prev : null;
  const pct = Math.round(G.factor * 100);
  const why = ad.ok ? `dépense ≈ ${r0(ad.tdee)}${pct ? ` ${pct > 0 ? "+" : "−"} ${Math.abs(pct)} %` : ""}` : "calculé par formule (peu de pesées)";
  return { week: last, n, I, T, diff, why, w1, dW: w1 != null && w0 != null ? r1(w1 - w0) : null };
}
// ---- les pas proposent un niveau d'activité (choix de Vuthy « C » puis « A », 05/12) ----
// Montré dans le bilan, jamais appliqué tout seul : seul « Passer à X » change le niveau du Profil.
// Spec : docs/superpowers/specs/2026-12-05-pas-proposent-niveau-design.md
const STEP_LEVELS = [[1.4, "Peu actif"], [1.55, "Modéré"], [1.7, "Actif"], [1.85, "Très actif"]]; // = la liste du Profil (ui.js)
const STEP_BANDS = [7500, 10000, 12500], STEP_MARGIN = 500, STEP_MIN_DAYS = 7, STEP_WINDOW = 14, STEP_NO_DAYS = 28;
const STEP_MAX = 50000; // au-delà : faute de frappe, jour ignoré (choix de Claude)
const STEP_HEALTH_H = 20; // Santé lue avant 20 h ce jour-là : journée pas finie (le pont iPhone n'écrit que les pas « jusqu'ici »), jour ignoré
// pas notés d'un jour, ou null (même règle que l'Accueil, activite.js, quand il est là)
function stepsOf(k) {
  const h = day(k).health; if (h && !(h.at >= parseKey(k).getTime() + STEP_HEALTH_H * 3600e3)) return null; // sans heure : ignoré aussi (= actSource.partial)
  if (typeof actSource === "function") { const s = actSource(k); return s.hasSteps ? +s.steps : null; }
  const d = day(k); if (d.steps == null || d.steps === "") return null; const v = +d.steps;
  return isFinite(v) && (d.health ? v >= 0 : v > 0) ? v : null;
}
function stepLevelSuggest() {
  const p = profile(), act = +p.activity; if (p.manualKcal || adaptiveTDEE().ok) return null; // seulement pendant le calcul de départ
  const no = Store.get("stepLvlNo", null); if (no && no.at && addDays(no.at, STEP_NO_DAYS) > todayKey()) return null;
  const t = todayKey(), L = [];
  for (let i = 1; i <= STEP_WINDOW; i++) { const v = stepsOf(addDays(t, -i)); if (v != null && v <= STEP_MAX) L.push(v); } // jours finis seulement
  if (L.length < STEP_MIN_DAYS) return null;
  const avg = L.reduce((a, b) => a + b, 0) / L.length;
  const cur = STEP_LEVELS.reduce((bi, l, i) => Math.abs(l[0] - act) < Math.abs(STEP_LEVELS[bi][0] - act) ? i : bi, 0);
  // les pas seuls : la muscu ne compte pas, « Modéré (étudiant + muscu) » la compte déjà (choix de Vuthy, 05/12)
  const lvl = x => STEP_BANDS.filter(b => x >= b).length, to = lvl(avg);
  // marge : la moyenne doit dépasser la limite du niveau actuel d'au moins 500 pas
  if (!(to > cur && lvl(avg - STEP_MARGIN) > cur) && !(to < cur && lvl(avg + STEP_MARGIN) < cur)) return null;
  const dKcal = Math.round(bmr(p, latestWeight()) * (STEP_LEVELS[to][0] - act) * (1 + GOALS[p.goal].factor) / 10) * 10;
  return { avg: Math.round(avg), n: L.length, from: act, to: STEP_LEVELS[to][0], fromL: STEP_LEVELS[cur][1], toL: STEP_LEVELS[to][1], dKcal };
}
function stepLevelHTML(s) {
  if (!s) return "";
  const nb = v => v.toLocaleString("fr-FR");
  return `<div class="wkrev-step"><div>Tes pas : <b>${nb(Math.floor(s.avg / 100) * 100)} par jour</b> (${s.n} j notés). Plutôt «&nbsp;${s.toL}&nbsp;» que «&nbsp;${s.fromL}&nbsp;».</div>
    <div class="xs mut">${s.dKcal >= 0 ? "+" : "−"}${nb(Math.abs(s.dKcal))} kcal par jour</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="small" data-act="stepLvlYes">Passer à ${s.toL}</button><button class="sec small" data-act="stepLvlNo">Non</button></div></div>`;
}
// données de la carte, pour le web et pour l'app iPhone (pont : mobile/src/data/bridge.ts, « review ») ; null = pas de carte
function weekReviewData() {
  const seen = Store.get("checkinSeen", {}) || {}; if (seen.week === weekKey()) return null;
  const R = weekReview(), SL = stepLevelSuggest(), P = adjProposal(); if (!R.n && !R.I.n && !SL && !P) return null;
  return { w1: R.w1, dW: R.dW, avg: R.I.avg, n: R.I.n, kcal: R.T.kcal, diff: R.diff, why: R.why, prop: P, steps: SL };
}
function checkinCardHTML() {
  const D = weekReviewData(); if (!D) return "";
  const nb = v => String(v).replace(".", ","), sg = v => (v > 0 ? "+" : v < 0 ? "−" : "±") + nb(Math.abs(v)), P = D.prop;
  // bilan du lundi (lot L4) : un objectif proposé, rien ne change sans « Accepter » ; « Garder » ou ✕ : on garde
  const ask = P ? `<div class="wkrev-why">${esc(P.why)}</div>${P.low ? `<div class="wkrev-warn">C'est moins de ${P.low} kcal par jour, le repère minimum conseillé. Tu peux l'accepter quand même.</div>` : ""}
    <div class="row" style="gap:8px;margin-top:10px"><button class="small" data-act="adjOk">Accepter</button><button class="sec small" data-act="adjKeep">Garder ${D.kcal} kcal</button></div>` : "";
  return `<div class="card wkrev"><div class="row between"><b class="sm">Bilan de la semaine</b><button class="ghost small" data-act="checkinSeen" aria-label="Fermer">✕</button></div>
    <div class="wkrev-l" data-act="checkinHist">
      <div>Poids tendance <b>${D.w1 != null ? nb(uBShow(D.w1)) + " " + uB() : "—"}</b>${D.dW != null ? ` <span class="mut">${sg(uBShow(D.dW))} ${uB()}</span>` : ""}</div>
      <div>Apport moyen <b>${D.avg != null ? D.avg + " kcal" : "—"}</b> <span class="mut">sur ${D.n} j</span></div>
      ${P ? `<div>Objectif proposé <b>${P.kcal} kcal</b> <span class="mut">(${sg(P.diff)})</span></div>`
        : `<div>Objectif <b>${D.kcal} kcal</b>${D.diff ? ` <span class="mut">(${sg(D.diff)})</span>` : ""} <span class="mut">· ${D.why}</span></div>`}</div>${ask}${stepLevelHTML(D.steps)}</div>`;
}
function checkinHistSheet() {
  const cur = weekKey(); const A = Store.get("adjust", {}) || {}; const hist = Object.fromEntries((A.hist || []).concat(A.kcal ? [[A.week, A.kcal]] : []));
  const rows = []; for (let i = 1; i <= 12; i++) { const w = addDays(cur, -7 * i); const W = weekWeights(w), I = weekIntake(w); if (!W.n && !I.n) continue; rows.push({ w, W, I, k: hist[addDays(w, 7)] }); }
  return `<div class="row between"><h2>Check-ins</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    <p class="xs mut">Poids moyen = moyenne de tes pesées du lundi au dimanche (jusqu'à 7).</p>
    ${rows.length ? `<table class="sm" style="width:100%;border-collapse:collapse"><tr class="xs mut"><td>Semaine du</td><td>Poids moyen</td><td>Écart</td><td>Mangé/j</td><td>Objectif suivant</td></tr>
    ${rows.map((r, i) => { const nx = rows[i + 1]; const d = nx && r.W.avg != null && nx.W.avg != null ? r1(r.W.avg - nx.W.avg) : null;
      return `<tr style="border-top:1px solid var(--line,#e5e7eb)"><td>${fmtDay(r.w).replace(/^\w+ /, "")}</td><td><b>${esc(r.W.avg ?? "—")}</b> <span class="xs mut">(${r.W.n})</span></td><td>${d == null ? "" : (d > 0 ? "+" : "") + d}</td><td>${esc(r.I.avg ?? "—")}</td><td>${esc(r.k ?? "")}</td></tr>`; }).join("")}</table>` : `<p class="mut">Pas encore de semaine complète.</p>`}`;
}
Object.assign(NUT_ACT, {
  checkinSeen: () => { weekReviewAnswer("close"); render(); },
  adjOk: () => { const P = adjProposal(); if (P && weekReviewAnswer("ok")) toast(`Nouvel objectif : ${P.kcal} kcal par jour ✓`); render(); },
  adjKeep: () => { const k = targets().kcal; weekReviewAnswer("keep"); toast(`Objectif gardé : ${k} kcal par jour`); render(); },
  checkinHist: () => openSheet(checkinHistSheet),
  stepLvlYes: () => { const s = stepLevelSuggest(); if (!s) return; Store.set("profile", Object.assign({}, Store.get("profile", {}), { activity: s.to })); toast(`Niveau d'activité : ${s.toL}. Objectif ${targets().kcal} kcal`); render(); },
  stepLvlNo: () => { Store.set("stepLvlNo", { at: todayKey() }); render(); },
});
