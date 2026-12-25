// ===================== FICHE RECETTE (une seule, en page entière) et page « Recettes » =====================
// Ouverte de la même façon depuis Explorer, le frigo (« Recettes qui les utilisent »), Ma semaine et le journal :
// data-act="fiOpen" + data-src = rec (data-v = identifiant), plan (data-d, data-m) ou entry (data-v = ligne du journal).
// Rien d'inventé : pas d'étapes ni de temps si la recette n'en a pas ; prix et valeurs inconnus dits comme tels.

const FI_SRC = { explore: "Explorer", fridge: "Cuisine", recettes: "Recettes", today: "Journal", home: "Accueil", diete: "Créer ma diète" };
// étapes et durée d'une idée gardée (texte écrit) : lignes après « Étapes », jusqu'à la rubrique suivante
function fiSteps(body) {
  const out = []; let on = false;
  for (const raw of body || []) { const l = raw.replace(/[*#]+/g, "").trim();
    if (/^(\d+\)\s*)?(les\s+)?([ée]tapes?|pr[ée]paration)\b/i.test(l)) { on = true; const r = l.split(/:\s*/).slice(1).join(": ").trim(); if (r) out.push(r); continue; }
    if (!on) continue; if (/^(\d+\)\s*)?(les\s+)?(ingr[ée]dients?|mat[ée]riel|rep[èe]res?|erreurs?|astuces?|macros?|valeurs|conservation)\b/i.test(l)) break;
    out.push(l.replace(/^(\d+[.)]|[-•])\s*/, "")); }
  return out.filter(Boolean);
}
const fiMin = txt => { const m = String(txt || "").match(/(\d{1,3})\s*min/i); return m && +m[1] > 0 ? +m[1] : 0; };
function fiRec(id) {
  const r = czRecipes().find(x => String(x.id) === String(id)); if (!r) return null; const body = r.body || [];
  const temps = body.find(l => /(temps|pr[ée]paration|dur[ée]e|pr[êe]t)[^.]{0,25}\d+\s*min/i.test(l));
  return { src: "rec", rid: r.id, kind: r.kind, name: r.name, portions: r.portions || 1, per: r.per, ings: r.ings.map(i => ({ name: i.name, g: +i.g || 0, pc: +i.pc || 0 })), steps: fiSteps(body), min: fiMin(temps) };
}
// recette affichée : les ingrédients sont ceux de toutes ses portions
function fiGet() {
  const F = S.fi; if (!F) return null;
  if (F.src === "rec") return fiRec(F.id);
  if (F.src === "plan") { const P = smPlan(), d = P && P.days[F.di], m = d && d.meals[F.mi]; if (!m) return null; const r = m.rid ? fiRec(m.rid) : null;
    return { src: "plan", P, di: F.di, mi: F.mi, date: d.date, meal: m.meal, noted: smNoted(P, F.di, F.mi), other: !!m.other, rid: r ? m.rid : null, kind: r ? r.kind : "", name: m.name, desc: m.photo_en, portions: 1, per: { kcal: m.kcal, p: m.p, c: m.c, f: m.f }, ings: (m.ingredients || []).map(i => ({ name: i.name, g: +i.g || 0, pc: +i.pc || 0 })), steps: m.steps ? String(m.steps).split("\n").map(x => x.replace(/^\s*(\d+[.)]|[-•])\s*/, "").trim()).filter(Boolean) : r ? r.steps : [], min: +m.prep_min || (r ? r.min : 0) }; }
  const e = (day(F.day).entries || []).find(x => x.id === F.id); if (!e) return null;
  const r = fiOfEntry(e); if (r && !(e.ings && e.ings.length)) return Object.assign(fiRec(r), { noted: true, date: F.day });
  return e.ings && e.ings.length ? { src: "entry", rid: r || null, name: e.name, portions: 1, per: { kcal: e.n.kcal, p: e.n.p, c: e.n.c, f: e.n.f }, ings: e.ings.map(i => ({ name: i.name, g: +i.g || 0, pc: 0 })), steps: r ? fiRec(r).steps : [], min: 0, noted: true, date: F.day } : null;
}
// recette d'une ligne du journal (son identifiant, sinon une recette du même nom)
function fiOfEntry(e) { const l = czRecipes(), r = (e.recipeId && l.find(x => x.id === e.recipeId)) || (["recette", "plan"].includes(e.src) && l.find(x => normN(x.name) === normN(e.name))); return r ? r.id : null; }
const fiHas = e => !!e && ((e.ings && e.ings.length > 0) || !!fiOfEntry(e));

// photo du plat si l'appareil peut en afficher une, sinon un grand dessin simple sur la couleur du thème (jamais « clé à ajouter »)
const fiPhotos = () => { const s = typeof aiSettings === "function" ? aiSettings() : {}; return !!(s.pollKey || s.geminiKey); };
function fiImg(R, size) { const ings = R.ings.map(i => i.name); if (fiPhotos() || DI.urls[dishKey(R.name)]) return dishImg(R.name, { desc: R.desc, ings, size }); return `<div class="fiemo${size === "wide" ? " fiwide" : ""}" aria-hidden="true">${smEmoji(R)}</div>`; }
const fiFrigo = () => pantryList().length > 0;
const fiQte = i => i.g > 0 ? smQte(i.g) : i.pc > 0 ? (i.pc === 1 ? "1 pièce" : `${String(r1(i.pc)).replace(".", ",")} pièces`) : "";
const fiFois = (R, n) => R.ings.map(i => ({ name: i.name, g: i.g * n / R.portions, pc: i.pc * n / R.portions }));
const fiCost = R => costIngs(R.ings.map(i => i.g > 0 ? { name: i.name, g: i.g } : { name: i.name, pc: i.pc || 1 }));
// « contient : … » (allergie) ou « tu n'en manges pas » d'après le profil ; un repère d'après les noms, comme dans la recherche
function fiAlerte(R) { const al = new Set(), av = new Set(); [{ name: R.name }, ...R.ings].forEach(i => { const w = pnFlags({ name: i.name }); if (!w) return; w.al.forEach(a => al.add(a)); if (w.av) av.add(i.name); }); return al.size ? `Contient : ${[...al].join(", ").toLowerCase()}` : av.size ? `Contient ce que tu ne manges pas : ${[...av].map(mtShort).join(", ").toLowerCase()}` : ""; }

function viewFiche() {
  const R = fiGet(), F = S.fi || {}, back = F.from === "fridge" && S.kTab === "plan" ? "Ma semaine" : FI_SRC[F.from] || "Retour", top = `${statusBanner()}${smTop(back, "fiBack")}`;
  if (!R) return `${top}<div class="card"><p class="sm">Cette recette n'existe plus.</p></div>`;
  const n = F.por || R.portions, A = czAvail(R.ings), C = fiCost(R), portion = R.portions > 1 ? "la portion" : "", al = fiAlerte(R);
  const infos = [R.per.kcal ? `${smNb(R.per.kcal)} kcal` : "calories inconnues", R.per.p ? `${smNb(R.per.p)} g de protéines` : "", R.min ? `${R.min} min` : "", C.cost != null ? `≈ ${smEur(C.cost / R.portions)}${portion ? " " + portion : ""}${C.known < C.n ? " (prix en partie connus)" : ""}` : ""].filter(Boolean).join(" · ");
  const frigo = !fiFrigo() ? [`${R.ings.length} ingrédient${R.ings.length > 1 ? "s" : ""}`, ""] : [!A.n ? "Aucun ingrédient noté" : A.have === A.n ? "Tu as tout chez toi" : `${A.have} ingrédient${A.have > 1 ? "s" : ""} sur ${A.n} dans ton frigo`, A.miss.length ? `il manque : ${A.miss.slice(0, 4).map(i => mtShort(i.name).toLowerCase()).join(", ")}${A.miss.length > 4 ? "…" : ""}` : ""];
  const L = czRemaining(), jour = R.date && R.date !== todayKey() ? smJour(R.date).toLowerCase() : "aujourd'hui";
  const rentre = R.noted ? [`Noté ${jour}`, "déjà compté dans ton journal"] : R.src === "plan" ? [`Prévu ${jour}`, `${mealSlot(R.meal).toLowerCase()} · compté dans les objectifs du jour`] : !R.per.kcal ? null : R.per.kcal <= L.kcal * 1.03 ? ["Rentre dans ta journée", `il te reste ${smNb(L.kcal)} kcal`] : ["Un peu plus que ta journée", L.kcal > 0 ? `il te reste ${smNb(L.kcal)} kcal` : "ta journée est déjà complète"];
  const has = i => CZ_BASICS.test(normN(i.name)) || !!fridgeFind(i.name);
  const ing = fiFois(R, n).map(i => `<div class="fiing"><span>${fiFrigo() ? `<i class="${has(i) ? "smgood" : "mut"}" aria-label="${has(i) ? "chez toi" : "à acheter"}">${has(i) ? "✓" : "○"}</i> ` : ""}${esc(i.name)}</span><span class="mut">${fiQte(i)}</span></div>`).join("");
  return `${top}${fiImg(R, "wide")}<h1 class="smh1">${esc(R.name)}</h1><p class="sm mut smsub">${infos}</p>${al ? `<p class="sm smwarn fial">⚠️ ${esc(al)}</p>` : ""}
    <div class="card fisum"><div><b>${frigo[0]}</b>${frigo[1] ? `<span>${esc(frigo[1])}</span>` : ""}</div>${rentre ? `<div><b>${rentre[0]}</b><span>${rentre[1]}</span></div>` : ""}</div>
    <div class="smbtns"><button class="sec" data-act="fiShop">🛒 + courses</button>${R.src === "plan" ? (R.noted || R.date < todayKey() ? "" : `<button class="sec" data-act="smRepOpen" data-d="${R.di}" data-m="${R.mi}">🔄 Remplacer</button>`) : `<button class="sec" data-act="fiWeek">📅 + ma semaine</button>`}</div>
    <button class="smbig" data-act="fiCookGo">Cuisiner maintenant</button>
    <div class="card"><div class="row between" style="align-items:center"><h2 style="margin:0">Ingrédients</h2><div class="fipor"><button class="sec" data-act="fiPor" data-v="-1" aria-label="Une portion de moins">−</button><span>${n === 1 ? "1 portion" : `${n} portions`}</span><button class="sec" data-act="fiPor" data-v="1" aria-label="Une portion de plus">+</button></div></div>${ing}</div>
    ${R.steps.length ? `<div class="card"><h2>Étapes</h2><ol class="fiol">${R.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>` : ""}
    ${R.per.kcal ? `<p class="xs mut smnote">Par portion : ${smNb(R.per.kcal)} kcal · ${smNb(R.per.p)} g de protéines · ${smNb(R.per.c)} g de glucides · ${smNb(R.per.f)} g de lipides.</p>` : ""}
    ${R.kind === "perso" ? `${smLink("fiAte", R.rid, "🍽️", "Déjà prête ? Noter une portion", "")}${smLink("recEdit", R.rid, "✎", "Modifier la recette", "")}` : ""}`;
}

// ---------- cuisiner : ingrédients retirés du frigo une seule fois ; ce qui n'est pas mangé va dans « Mes préparations » ----------
function fiCookSheet() {
  const R = fiGet(); if (!R) return ""; const K = S.fiCook, reste = K.n - K.eat, det = R.noted, step = (k, v, l) => `<div class="fistep"><span>${l}</span><div class="fipor"><button class="sec" data-act="fiN" data-k="${k}" data-v="-1" aria-label="Moins">−</button><b>${v}</b><button class="sec" data-act="fiN" data-k="${k}" data-v="1" aria-label="Plus">+</button></div></div>`;
  return `<div class="row between"><h2>${esc(R.name)}</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    ${R.steps.length ? `<ol class="fiol">${R.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : `<p class="sm mut" style="margin-top:0">${esc(fiFois(R, K.n).map(i => `${mtShort(i.name)} ${fiQte(i)}`.trim()).join(" · "))}</p>`}
    ${step("n", K.n, "Portions cuisinées")}${det ? "" : step("eat", K.eat, "J'en mange maintenant")}
    <p class="xs mut">${reste > 0 && !det ? (reste === 1 ? "1 portion gardée dans tes préparations. " : `${reste} portions gardées dans tes préparations. `) : ""}${fiFrigo() ? "Les ingrédients seront retirés de ton frigo." : ""}${det ? " Ce repas est déjà noté : il ne sera pas compté deux fois." : ""}</p>
    <button class="smbig" data-act="fiDone">C'est prêt</button>`;
}
function fiDone() {
  const R = fiGet(), K = S.fiCook; if (!R || !K) return; const plan = R.src === "plan", k = plan && R.date < todayKey() ? R.date : todayKey(), eat = R.noted ? 0 : K.eat, reste = R.noted ? 0 : K.n - eat; if (!eat && !reste && !R.noted) { toast("Choisis au moins une portion"); return; }
  const ings = fiFois(R, 1), per = {}, g = Math.round(ings.reduce((t, i) => t + (i.g || i.pc * (gPerPcOf(i.name) || 0)), 0)) || 100, perso = R.kind === "perso" && recipes().find(x => x.id === R.rid);
  ["kcal", "p", "c", "f"].forEach(x => per[x] = +R.per[x] || 0);
  const fin = eat ? smDoublon(k) : () => {}; smUndoable(["d-" + k, "fridge", "fridgelog", "batch", "shoplist"], "", () => { const bouts = [];
    if (eat) { const dd = clone(day(k)); dd.entries = dd.entries || []; dd.acts = dd.acts || []; let e;
      if (plan) { const x = smPer100(R.P.days[R.di].meals[R.mi], R.P); e = makeEntry({ name: R.name, per100: x.per100, src: "plan" }, x.g * eat, mealSlot(R.meal)); e.pm = smPm(R.P, R.di, R.mi); }
      else if (perso) { const f = recipeAsFood(perso); e = makeEntry(f, f.unit * eat, S.fi.slot || ""); }
      else e = makeEntry({ name: R.name, per100: Object.fromEntries(Object.entries(per).map(([a, v]) => [a, v / g * 100])), src: "plan" }, g * eat, "");
      if (R.rid) e.recipeId = R.rid; if (!perso || plan) e.ings = ings.filter(i => i.g > 0).map(i => ({ name: i.name, g: Math.round(i.g * eat) }));
      dd.entries.push(e); saveDay(k, dd); bouts.push(eat === 1 ? "1 portion notée" : `${eat} portions notées`); }
    if (reste > 0) { const b = clone(Store.get("batch", { items: [] })); b.items = b.items || []; b.items.unshift({ id: uid(), name: R.name, portions: reste, left: reste, portionG: g, per, date: todayKey(), recipeId: R.rid || null, used: true }); Store.set("batch", b); bouts.push(reste === 1 ? "1 portion gardée" : `${reste} portions gardées`); }
    let out = 0; fiFois(R, K.n).forEach(i => { const q = i.g || i.pc * (gPerPcOf(i.name) || 0); if (q > 0 && fridgeConsume(i.name, q)) out++; });
    if (out) bouts.push("frigo à jour"); return bouts.join(" · ") || "C'est noté"; });
  closeSheet(); fin(); render();
}
// ---------- + ma semaine ----------
function fiWeekSheet() {
  const R = fiGet(), P = smPlan(); if (!R || !P) return ""; const sk = smSkip(P);
  return `<div class="row between"><h2>Ajouter à ma semaine</h2><button class="sec small" data-act="closeSheet">Fermer</button></div><p class="sm mut" style="margin-top:0">Elle remplace le repas que tu touches. Tu peux annuler juste après.</p>
    ${P.days.map((d, di) => { if (d.date < todayKey()) return ""; const T = smTargets(d.date), tot = d.meals.reduce((t, m) => t + (+m.kcal || 0), 0), l = d.meals.map((m, mi) => { if (sk(di, mi)) return ""; const v = tot - m.kcal + R.per.kcal; return `<button class="smopt" data-act="fiWeekGo" data-d="${di}" data-m="${mi}"><span class="smt"><b>${esc(mealSlot(m.meal))}</b><span>${esc(m.name)}</span></span><span class="xs mut fiday">journée à<br>${smNb(v)} / ${smNb(T.kcal)}</span></button>`; }).join(""); return l ? `<h3>${d.date === todayKey() ? "Aujourd'hui" : smJour(d.date)}</h3>${l}` : ""; }).join("")}`;
}
function fiShop() {
  const R = fiGet(); if (!R) return; const n = S.fi.por || R.portions;
  if (R.src === "plan" && smListed(R.P)) { toast("Déjà compté dans la liste de ta semaine"); return; }
  const ings = fiFois(R, n).map(i => i.g > 0 ? { name: i.name, g: Math.round(i.g) } : { name: i.name, pc: i.pc || 1 }), cle = R.src === "plan" ? "rec:" + smPm(R.P, R.di, R.mi) : "rec:" + (R.rid || normN(R.name)); let c;
  if (typeof shopSync === "function") { const r = shopSync(cle, R.name, ings); c = smNoms(r && r.added).length + smNoms(r && r.changed).length; if (R.src === "plan") { const P = clone(R.P); P.une = [...new Set([...(P.une || []), cle])]; smSave(P); } } else c = shopAddMissing(ings, R.src === "plan" ? "plan" : R.name);
  toast(c ? (c === 1 ? "1 article ajouté à ta liste" : `${c} articles ajoutés à ta liste`) : "Tout est déjà chez toi, ou sur ta liste"); render();
}

// ---------- page « Recettes » (l'onglet a quitté la Cuisine : elle s'ouvre depuis Explorer et depuis le frigo) ----------
function viewRecettes() {
  const V = fiFrigo() ? S.rcV || "frigo" : "toutes", R = czRemaining(), all = czRecipes().map(r => Object.assign(r, { A: czAvail(r.ings), fit: czFit(r.per, R), C: costIngs(r.ings) })), part = r => r.A.have / (r.A.n || 1);
  const rows = V === "frigo" ? all.filter(r => r.A.have > 0).sort((a, b) => (S.czUrgent ? b.A.urgent.length - a.A.urgent.length : 0) || part(b) + 0.1 * b.A.urgent.length - part(a) - 0.1 * a.A.urgent.length || b.fit - a.fit) : all.slice().sort((a, b) => a.name.localeCompare(b.name));
  const card = r => `<button class="rcrow" data-act="fiOpen" data-src="rec" data-v="${esc(r.id)}">${fiPhotos() || DI.urls[dishKey(r.name)] ? `<span class="rcimg" data-dish="${dishKey(r.name)}">${dishImg(r.name, { ings: r.ings.map(i => i.name), size: "mini" })}</span>` : `<span class="smi" aria-hidden="true">${smEmoji(r)}</span>`}<span class="smt"><b>${esc(r.name)}</b>
      <span>${!fiFrigo() ? "" : r.A.miss.length ? `${r.A.have}/${r.A.n} · il manque : ${esc(r.A.miss.slice(0, 3).map(i => mtShort(i.name).toLowerCase()).join(", "))}${r.A.miss.length > 3 ? "…" : ""}` : "tout est chez toi"}</span>
      ${r.A.urgent.length ? `<span class="smwarn">à finir vite : ${esc(r.A.urgent.map(i => i.name).join(", "))}</span>` : ""}
      <span>${r.per.kcal ? `${smNb(r.per.kcal)} kcal · ${smNb(r.per.p)} g de protéines` : "calories inconnues"}${r.C.cost != null ? ` · ≈ ${smEur(r.C.cost / r.portions)}` : ""}${r.kind === "idee" ? " · idée gardée" : ""}</span></span><span aria-hidden="true">›</span></button>`;
  return `${statusBanner()}${smTop(FI_SRC[S.rcFrom] || "Explorer", "rcBack")}<h1 class="smh1">Recettes</h1><p class="sm mut smsub">Il te reste ${smNb(R.kcal)} kcal et ${smNb(R.p)} g de protéines aujourd'hui.</p>
    ${fiFrigo() ? `<div class="segtabs rcseg" role="tablist">${[["frigo", "Avec mon frigo"], ["toutes", "Toutes"]].map(([k, l]) => `<button role="tab" aria-selected="${V === k}" class="${V === k ? "on" : ""}" data-act="rcV" data-v="${k}">${l}</button>`).join("")}</div>` : ""}
    <div class="card rclist">${rows.length ? rows.map(card).join("") : `<p class="sm">${all.length ? "Aucune de tes recettes n'utilise ce qu'il y a dans ton frigo." : "Pas encore de recette ici."}</p>`}</div>
    <button class="sec smbig2" data-act="recNew">+ Créer une recette</button>${czFold("idees", "💡 Nouvelles idées", ideasHTML)}`;
}
// ancien onglet « Recettes » demandé par S.kTab : la page Recettes, ou directement la fiche si une recette précise est demandée (frigo)
function czRedirige() {
  if (S.tab !== "fridge" || !/^(recettes|idees)$/.test(S.kTab || "")) return; const id = S.czFirst; S.kTab = "frigo"; S.czFirst = null;
  if (id && czRecipes().some(r => String(r.id) === String(id))) { S.fi = { src: "rec", id, from: "fridge", day: S.day }; S.tab = "recette"; } else { S.rcFrom = "fridge"; S.rcV = "frigo"; S.tab = "recettes"; }
}
// anciens liens (onglets « Recettes », « Idées », « Plan », « Besoins », « Batch », « Budget ») → leur nouvel endroit
function czGoTab(v) {
  S.czShare = false; S.sheet = null;
  if (v === "recettes" || v === "idees") { if (S.tab !== "recettes") S.rcFrom = S.tab; S.tab = "recettes"; S.rcV = "frigo"; if (v === "idees") S.czFold = Object.assign(S.czFold || {}, { idees: true }); }
  else { S.tab = "fridge"; S.kTab = CZ_OLD[v] || v; if (["budget", "besoins"].includes(v)) S.czFold = Object.assign(S.czFold || {}, { [v]: true }); }
  window.scrollTo(0, 0); render();
}
const fiRetour = t => { S.sheet = null; ACT.tab({ dataset: { v: t || "explore" } }); };

Object.assign(RECIPE_ACT, {
  fiOpen: el => { const d = el.dataset, F = { src: d.src || "rec", from: S.tab === "recette" ? (S.fi || {}).from : S.tab, y: window.scrollY };
    if (F.src === "plan") { F.di = +d.d; F.mi = +d.m; } else { F.id = d.v; F.day = S.day; } S.fi = F; S.sheet = null; S.tab = "recette"; window.scrollTo(0, 0); render(); },
  fiBack: () => { const F = S.fi || {}, y = F.y || 0; S.fi = null; if (F.from === "recettes") { S.tab = "recettes"; S.sheet = null; render(); } else fiRetour(F.from); requestAnimationFrame(() => window.scrollTo(0, y)); },
  fiPor: el => { const R = fiGet(); if (!R) return; S.fi.por = Math.max(1, Math.min(20, (S.fi.por || R.portions) + +el.dataset.v)); render(); },
  fiCookGo: () => { const R = fiGet(); if (!R) return; S.fiCook = { n: S.fi.por || R.portions, eat: 1 }; openSheet(fiCookSheet); },
  fiN: el => { const K = S.fiCook, k = el.dataset.k; K[k] = Math.max(k === "n" ? 1 : 0, Math.min(20, K[k] + +el.dataset.v)); if (K.eat > K.n) { if (k === "eat") K.n = K.eat; else K.eat = K.n; } renderSheet(); },
  fiDone, fiShop,
  fiAte: el => { S.day = todayKey(); ACT.recPick(el); },
  fiWeek: () => { const P = smPlan(); if (!P || P.days[P.days.length - 1].date < todayKey()) { toast("Crée d'abord ta semaine"); S.dt = null; smGoto("diete"); return; } openSheet(fiWeekSheet); },
  fiWeekGo: el => { const R = fiGet(), P0 = smPlan(), di = +el.dataset.d, mi = +el.dataset.m; if (!R || !P0) return; const old = P0.days[di].meals[mi], m = { meal: old.meal, name: R.name, kcal: r1(R.per.kcal), p: r1(R.per.p), c: r1(R.per.c), f: r1(R.per.f), ingredients: fiFois(R, 1).map(i => i.g > 0 ? { name: i.name, g: Math.round(i.g) } : { name: i.name, g: 0, pc: i.pc }) }; if (R.rid) { m.rid = R.rid; m.por = 1; }
    closeSheet(); smChange(P0, Object.assign(mtReplace(P0, di, mi, m), { rec: P0.rec }), `Ajoutée à ${P0.days[di].date === todayKey() ? "aujourd'hui" : smJour(P0.days[di].date).toLowerCase()}`); render(); },
  rcAll: () => { S.rcFrom = S.tab; S.tab = "recettes"; S.rcV = "toutes"; window.scrollTo(0, 0); render(); },
  rcV: el => { S.rcV = el.dataset.v; render(); },
  rcBack: () => { const t = S.rcFrom; S.rcFrom = null; fiRetour(["recettes", "recette"].includes(t) ? "explore" : t); },
  czSub: el => czGoTab(el.dataset.v),
  // « Depuis mon plan de repas » (Courses) : la même liste que le bouton de Ma semaine
  czPlanShop: (f0 => function () { const P = smPlan(); return P && smIngs(P).length ? RECIPE_ACT.smShop() : f0.apply(this, arguments); })(RECIPE_ACT.czPlanShop)
});
// recette créée ou modifiée depuis ces pages : on y reste (avant : retour à la feuille « Ajouter »)
["recSave", "recDel"].forEach(k => { const f0 = RECIPE_ACT[k]; RECIPE_ACT[k] = function () { const ici = ["recettes", "recette"].includes(S.tab), r = f0.apply(this, arguments); if (ici && S.sheet === addSheet) { closeSheet(); if (k === "recDel") { S.fi = null; S.tab = "recettes"; } else S.rcV = "toutes"; render(); } return r; }; });
