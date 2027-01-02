// ===================== LE FRIGO (25/12) : l'écran et ses pages (règles et données : frigo.js ; gestes : frigogestes.js) =====================
// « Mon frigo » a un seul but : voir ce qu'il faut finir. Tout le reste est une page entière avec retour (jamais une petite feuille).
// Page ouverte : S.fg = { p: "item"|"edit"|"add"|"new"|"ranger"|"mois"|"3d"|"reste", … , from: page d'avant }.
// Classe « fgc » et pas « card » : la 1re « card » d'un écran devient foncée (theme.js), ici les pastilles de date doivent rester lisibles.
function fgGo(p, o) { fgBarClose(); S.fg = Object.assign({ p, from: S.fg || null }, o); S.fgOpen = null; window.scrollTo(0, 0); render(); }
function fgLeave() { const f = S.fg; if (f && f.tab) { S.fg = null; S.tab = f.tab; window.scrollTo(0, 0); render(); return; } S.fg = f && f.from || null; S.fgOpen = null; window.scrollTo(0, 0); render(); }
const fgById = id => (fridgeDoc().items || []).find(i => i.id === id && i.qty > 0);
const fgToStore = () => shopAll().filter(s => s.done && s.tor);
const FG_AT = { frigo: "au frigo", congel: "au congélo", placard: "au placard" };
const FG_PUT = { frigo: "Ajouter au frigo", congel: "Ajouter au congélo", placard: "Ajouter au placard" };
const fgTile = (n, c) => `<span class="fgtile" aria-hidden="true">${fgIcon(n, c)}</span>`;
const fgPillHTML = it => { const [t, c] = fgPill(it); return `<span class="fgpill ${c}">${t}</span>`; };
const fgZoneNom = (ic, l) => tSens(`${ic} ${l}`, "frigo"); // « 🗄️ Placard » : l'endroit, pas un nom tapé par la personne
const fgHead = (back, title, sub) => `<button class="fgback" data-act="fgBack">${tSens("‹ " + back, "retour")}</button><h1>${title}</h1>${sub ? `<p class="fglead">${sub}</p>` : ""}`;
const fgSeg = (cls, act, list, on, lab) => `<div class="fgsegs ${cls}" role="tablist" aria-label="${lab}">${list.map(([k, l]) => `<button role="tab" aria-selected="${k === on}" class="${k === on ? "on" : ""}" data-act="${act}" data-v="${k}">${l}</button>`).join("")}</div>`;
const fgChip = (act, v, l, on) => `<button class="fgchip${on ? " on" : ""}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!on}">${l}</button>`;

// ---------- une ligne ----------
function fgSub(i) {
  const was = S.fgWas && S.fgWas[i.id];
  if (was) return `${fgQty(i)} (il en restait ${fgAmt(i.name, was, i.unit === "pc" ? "pc" : "g")})`;
  if (i.zone === "congel" && i.frozen) return `${fgQty(i)} · ${i.frozen === todayKey() ? "congelé aujourd'hui" : `congelé le ${fgShortDate(i.frozen)}`}${i.thaw && i.thaw >= todayKey() ? ` · à sortir la veille de ${fgDay(i.thaw)}` : ""}`;
  return `${fgQty(i)}${i.opened ? " · ouvert" : ""}`;
}
function fgRow(i, o = {}) {
  const st = fgStaple(i), id = esc(i.id), op = S.fgOpen && S.fgOpen.id === i.id ? (S.fgOpen.dir < 0 ? " openl" : " openr") : "", sub = o.look ? `${fgWords().ddm} ${/avant$/.test(fgWords().ddm) ? "le " : ""}${fgShortDate(i.exp)}` : st ? (i.lvl ? (i.lvl === "presque" && fgShopHas(i.name) ? "✓ ajouté à ta liste de courses" : "") : `avant : ${fgQty(i)}`) : fgSub(i) + (o.zone && (i.zone || "frigo") !== o.zone ? ` · ${FG_AT[i.zone || "frigo"]}` : "");
  const pill = st && !fgLook(i) ? "" : fgPillHTML(i), lab = [capFr(i.name), sub, pill ? fgPill(i)[0] : ""].filter(Boolean).join(", ");
  return `<div class="fgrow${op}" data-fgid="${id}"${st || i.zone === "congel" ? ' data-nofreeze=""' : ""}>
    <div class="fgside fgl" aria-hidden="true"><button tabindex="-1" data-act="fgFreeze" data-v="${id}"><i>❄️</i>Congeler</button></div>
    <div class="fgside fgr" aria-hidden="true"><button tabindex="-1" class="ate" data-act="fgAte" data-v="${id}"><i>✓</i>${st ? "Fini" : tSens("Mangé", "frigo")}</button><button tabindex="-1" class="bin" data-act="fgTrash" data-v="${id}"><i>🗑</i>${tSens("Jeté", "frigo")}</button></div>
    <div class="fgfront" role="button" tabindex="0" data-act="fridgeEdit" data-v="${id}" aria-label="${esc(lab)}. Ouvrir la fiche">${fgTile(i.name, i.cat)}<span class="grow"><b class="fgn">${esc(i.name)}</b>${sub ? `<span class="fgsub">${esc(sub)}</span>` : ""}</span>${pill}</div>
    ${st && !o.look ? `<div class="fglvl" role="radiogroup" aria-label="${esc(`Où en est : ${i.name}`)}">${FG_LVLS.map(([k, l]) => `<button role="radio" aria-checked="${fgLvl(i) === k}" class="${fgLvl(i) === k ? "on" : ""}" data-act="fgLvl" data-v="${id}" data-l="${k}">${l}</button>`).join("")}</div>` : ""}</div>`;
}
const fgCard = (cls, title, count, body, foot = "") => `<div class="fgc ${cls}"><div class="fgh"><h3>${title}</h3>${count === "" ? "" : `<span class="fgcount">${count}</span>`}</div>${body}${foot}</div>`;

// ---------- l'écran « Mon frigo » ----------
function fgStoreRow() { const n = fgToStore().length; return n ? `<button class="fgtorow" data-act="fgStore"><span aria-hidden="true">🛒</span><span class="grow"><b>${n > 1 ? `${n} produits de tes courses à ranger` : "1 produit de tes courses à ranger"}</b><small>Dates déjà proposées · 1 toucher</small></span><span aria-hidden="true">›</span></button>` : ""; }
function fgTodayCard() { // le rappel reste ici : jamais sur l'Accueil ni dans le Journal
  const U = fridgeUrgent().filter(i => i.daysLeft === 0); if (!U.length) return ""; const R = fgBestRecipe();
  return `<div class="fgnote"><b>⏳ ${U.length > 1 ? `${U.length} produits à finir aujourd'hui` : "1 produit à finir aujourd'hui"}</b><span class="fgn">${esc(U.slice(0, 4).map(i => i.name).join(", "))}${U.length > 4 ? "…" : ""}</span>${R ? `<button class="fglink" data-act="fgRecipe" data-v="${esc(R.r.id)}">🍳 Une idée qui va avec ta journée ›</button>` : ""}</div>`;
}
function fgFindHTML(q) {
  const n = normN(q), L = n ? fridgeItems().filter(i => normN(i.name).includes(n)).sort(fgByDate) : [];
  if (!n) return `<p class="fglead">Écris le nom d'un produit : on cherche au frigo, au congélo et au placard.</p>`;
  if (!L.length) return `<div class="fgc fgmid"><h3>Pas de « ${esc(recupTel(q))} » chez toi</h3><button class="fggo" data-act="fridgeAddOpen">＋ L'ajouter</button></div>`;
  return FG_ZONES.map(([z, ic, l]) => { const M = L.filter(i => (i.zone || "frigo") === z); return M.length ? fgCard("", fgZoneNom(ic, l), M.length, M.map(i => fgRow(i)).join("")) : ""; }).join("");
}
function viewFridge() {
  if (!fgOn()) return fgWelcome();
  if (S.fgTour) return fgTourHTML();
  const items = fridgeItems(), z = FRIDGE_ZONES[S.fgz] ? S.fgz : "frigo", of = k => items.filter(i => (i.zone || "frigo") === k), left = fgLeft();
  fgVisit(items);
  const top = `<div class="fgtop"><h1>Mon frigo</h1><button class="fgico" data-act="fgFind" aria-label="Chercher un produit" aria-expanded="${S.fgq != null}">🔍</button><button class="fgico" data-act="fgMonth" aria-label="Mon frigo du mois">📊</button><button class="fgico" data-act="fg3d" aria-label="Voir en 3D">3D</button></div>`;
  if (S.fgq != null) return `<div class="fgv">${top}<input id="fgq" type="search" enterkeyhint="search" placeholder="Chercher dans mon frigo" aria-label="Chercher dans mon frigo" value="${esc(S.fgq)}" autocomplete="off"><div id="fgres">${fgFindHTML(S.fgq)}</div></div>`;
  const store = fgStoreRow();
  if (!items.length && !left.length) return `<div class="fgv">${store}<div class="fgempty"><div class="fgbig" aria-hidden="true">🧊</div><h1>Ton frigo est vide</h1><p>Pas besoin de tout ranger d'un coup : ajoute juste ce que tu vois maintenant. Ensuite il se remplit tout seul avec tes courses, et se vide quand tu notes tes repas.</p><button class="fggo fgadd" data-act="fridgeAddOpen">＋ Ajouter ce que je vois</button></div></div>`;
  const look = S.fgLook ? `<div class="fgnote" role="status"><b>✨ Ton frigo a changé de look</b><span>Tous tes produits sont là. Rien n'a été effacé.</span></div>` : "";
  const seg = fgSeg("fgseg", "fgZone", FG_ZONES.map(([k, , l]) => [k, `${l} ${of(k).length + (k === "frigo" ? left.length : 0)}`]), z, "Endroit");
  const mine = of(z).sort(fgByDate), bad = mine.filter(fgLook), soon = z === "frigo" ? fridgeUrgent() : z === "placard" ? mine.filter(fgUrgent) : [], ids = new Set([...bad, ...soon].map(i => i.id)), rest = mine.filter(i => !ids.has(i.id));
  const R = soon.length && z === "frigo" ? fgBestRecipe() : null, w = R ? (R.n > 1 ? `🍳 Une recette avec ces ${R.n}` : "🍳 Une recette pour le finir") + (R.r.per.kcal ? ` · ${r0(R.r.per.kcal)} kcal` : "") : "";
  const cards = [
    z === "frigo" && left.length ? fgCard("fgleft", "🍲 Restes et batch", left.length, left.map(fgLeftRow).join(""), `<p class="fglead">Une portion mangée = notée au journal avec les vraies calories de la recette.</p>`) : "",
    bad.length ? fgCard("fgbad", "À regarder", bad.length, bad.map(i => fgRow(i, { look: true })).join(""), `<p class="fglead">Date dépassée mais pas dangereuse : regarde, sens, goûte avant de jeter.</p>`) : "",
    soon.length ? fgCard("czsoon", "⏳ À finir vite", soon.length, soon.map(i => fgRow(i, { zone: z })).join(""), R ? `<button class="fgsoft" data-act="fgRecipe" data-v="${esc(R.r.id)}">${w}</button>` : "") : "",
    rest.length ? fgCard("fgrest", z === "congel" ? "❄️ Congélo" : z === "placard" ? fgZoneNom("🗄️", "Placard") : soon.length || bad.length ? "Le reste" : "🧊 Frigo", z === "placard" && rest.some(fgStaple) ? "sans peser" : rest.length, rest.map(i => fgRow(i)).join("")) : "",
    !mine.length && !soon.length && !(z === "frigo" && left.length) ? `<div class="fgc fgmid"><p class="fglead">${z === "congel" ? "Rien au congélo. Glisse un produit vers la droite pour le congeler." : z === "placard" ? "Rien au placard pour l'instant." : "Rien au frigo pour l'instant."}</p></div>` : ""].join("");
  return `<div class="fgv">${top}${store}${look}${S.fgLook ? "" : fgAsk() ? fgAskHTML() : fgTodayCard()}${seg}${S.fgHint && z !== "placard" ? `<p class="fghint">← mangé ou jeté · → congeler</p>` : ""}${cards}<button class="fggo fgadd" data-act="fridgeAddOpen">＋ Ajouter</button></div>`;
}
// à chaque ouverture de l'onglet : la ligne des gestes (3 premières fois), « a changé de look » (une seule fois)
function fgVisit(items) {
  if (S.fgSeen) return; S.fgSeen = true; const c = fgCfg(), o = {};
  if (c.on == null && items.length) o.on = true;
  if (!c.look) { S.fgLook = c.on == null && items.length > 0; o.look = true; }
  S.fgHint = (c.hint || 0) < 3; if (S.fgHint) o.hint = (c.hint || 0) + 1;
  if (Object.keys(o).length) setTimeout(() => fgCfgSet(o), 0);
}

// ---------- toucher un produit ----------
function fgAmounts(i) { // Tout · ½ · une portion courante
  const pc = i.unit === "pc", L = [[i.qty, `Tout · ${fgQty(i)}`]], add = q => { if (q > 0 && q < i.qty * 0.95 && !L.some(x => Math.abs(x[0] - q) < (pc ? 0.4 : 5))) L.push([q, fgAmt(i.name, q, pc ? "pc" : "g")]); };
  const half = pc ? i.qty / 2 : i.qty >= 100 ? Math.round(i.qty / 20) * 10 : i.qty / 2;
  if (!pc || Number.isInteger(half) || i.qty === 1) L.push([half, `½ · ${fgAmt(i.name, half, pc ? "pc" : "g")}`]);
  if (pc) { add(1); if (i.qty > 4) add(2); } else { const c = i.cat || guessCat(i.name); add(c === "viande" || c === "poisson" ? 150 : c === "fromage" || c === "sauce" ? 30 : fgLiquid(i.name) ? 250 : c === "legume" ? 50 : 100); }
  return L;
}
function fgHowQ(i) { const f = S.fg; return f.other ? fgRead(f.txt, f.u, i) : f.q != null ? f.q : (fgAmounts(i)[0] || [i.qty])[0]; }
function fgUnits(name, pc) { const u = fgUS() ? (fgLiquid(name) ? [["floz", "fl oz"], ["g", "ml"]] : [["oz", "oz"], ["lb", "lb"], ["g", "g"]]) : fgLiquid(name) ? [["g", "ml"], ["cl", "cl"], ["kg", "L"]] : [["g", "g"], ["kg", "kg"]]; return pc === true ? [["pc", tSens(fgWord(name, 2), "unité")], ...u] : pc === false ? [...u, ["pc", tSens(fgWord(name, 2), "unité")]] : u; }
const FG_UK = { g: 1, cl: 10, kg: 1000, oz: 28.3495, lb: 453.592, floz: 29.5735 };
function fgRead(txt, u, i) { // ce qui est tapé → dans l'unité du produit
  const v = parseFloat(String(txt || "").replace(",", ".")); if (!(v > 0)) return 0; const pc = i.unit === "pc", gp = pcG(i);
  return u === "pc" ? (pc ? v : v * gp) : pc ? v * (FG_UK[u] || 1) / gp : v * (FG_UK[u] || 1);
}
function fgLeftTxt(i) { const q = fgHowQ(i), l = i.qty - q; return !(q > 0) ? "Écris une quantité." : l <= 0.05 ? "Il n'en restera plus." : `Il restera ${fgAmt(i.name, l, i.unit === "pc" ? "pc" : "g")}${i.exp ? ", avec la même date." : "."}`; }
function fgPageItem(f) {
  const i = fgById(f.id); if (!i) return fgHead("Frigo", "Ce produit n'est plus là"); const st = fgStaple(i), z = i.zone || "frigo", food = fgFood(i), d = expDays(i);
  const line = (act, ic, t, s) => `<button class="fgline" data-act="${act}" data-v="${esc(i.id)}"><span class="fgtile" aria-hidden="true">${ic}</span><span class="grow"><b>${t}</b><span class="fgsub">${s}</span></span><span aria-hidden="true">›</span></button>`;
  const p = z !== "congel" ? fgProp(i.name, { cat: i.cat || guessCat(i.name), zone: "congel" }) : null, k = fgKind(i), W = fgWords();
  const how = st ? `<h2 class="fglab">Où en est-il ?</h2><div class="fghow fglvl">${FG_LVLS.map(([l, t]) => `<button class="${fgLvl(i) === l ? "on" : ""}" aria-pressed="${fgLvl(i) === l}" data-act="fgLvl" data-v="${esc(i.id)}" data-l="${l}">${t}</button>`).join("")}</div>${fgLvl(i) === "presque" && fgShopHas(i.name) ? `<p class="fglead">✓ ajouté à ta liste de courses</p>` : ""}
      <button class="fggo" data-act="fgEat" data-v="${esc(i.id)}">✓ Fini</button>`
    : `<h2 class="fglab">Combien en as-tu pris ?</h2><div class="fghow">${fgAmounts(i).map(([q, l], n) => fgChip("fgHow", q, l, !f.other && (f.q != null ? f.q === q : n === 0))).join("")}${fgChip("fgHow", "autre", "Autre…", f.other)}</div>
      ${f.other ? `<div class="fgother"><input id="fgHow" type="number" inputmode="decimal" min="0" value="${esc(f.txt || "")}" aria-label="Quantité prise"><select id="fgHowU" aria-label="Unité">${fgUnits(i.name, i.unit === "pc" ? true : undefined).map(([u, l]) => `<option value="${u}" ${f.u === u ? "selected" : ""}>${l}</option>`).join("")}</select></div>` : ""}
      <p class="fglead" id="fgLeft" aria-live="polite">${fgLeftTxt(i)}</p>
      <button class="fggo" data-act="fgEat" data-v="${esc(i.id)}">${food ? FG_MEAL_TXT[fgMeal()] : "✓ Mangé"}</button>`;
  return `<button class="fgback" data-act="fgBack">‹ Frigo</button><div class="fghero"><span class="fgtile xl" aria-hidden="true">${fgIcon(i.name, i.cat)}</span><div><h1 class="fgn">${esc(i.name)}</h1><p class="fglead">${st ? "" : `${fgQty(i)} · `}${FG_AT[z]} ${st && d == null ? "" : `· ${fgPillHTML(i)}`}</p></div></div>
    ${i.exp ? `<p class="fglead">${esc(`${capFr(k === "ddm" ? W.ddm : W.dlc)} ${/avant$/.test(k === "ddm" ? W.ddm : "") ? "le " : ""}${fgShortDate(i.exp)}`)}${i.expAuto ? " · date proposée" : ""}${d < 0 && k === "ddm" ? ". Date dépassée mais pas dangereuse : regarde, sens, goûte avant de jeter." : ""}</p>` : ""}
    ${how}<button class="fgsoft" data-act="fgThrow" data-v="${esc(i.id)}">🗑 Jeté</button>
    <div class="fgc fglines">${z === "congel" ? line("fgThaw", "🧊", "Mettre au frigo", "il décongèle : à finir vite") + line("fgThawDay", "🔔", "Me rappeler de le sortir", i.thaw && i.thaw >= todayKey() ? `prévu la veille de ${fgDay(i.thaw)}` : "la veille du jour que tu choisis") : st ? "" : line("fgFreeze", "❄️", "Congeler", p ? `nouvelle date : ≈ ${fgDur(p.days)}` : "il passe au congélo")}
      ${st || z === "congel" ? "" : line("fgOpened", "📭", i.opened ? "Ouvert" : "Ouvert aujourd'hui", i.opened ? `depuis ${fgDay(i.opened)}` : "la date se raccourcit toute seule")}${line("fgEdit", "✏️", "Modifier", "quantité, date, endroit")}</div>`;
}
function fgPageEdit(f) {
  const it = fgById(f.id); if (!it) return fgHead("Frigo", "Ce produit n'est plus là"); const W = fgWords();
  return `${fgHead("Retour", `Modifier`)}<div class="fgc"><p class="fgn" style="margin:0 0 6px"><b>${esc(it.name)}</b></p>
      <div class="row"><div class="grow"><label for="fiQ">Quantité</label><input id="fiQ" type="number" inputmode="decimal" value="${r1(it.qty)}"></div>
      <div><label for="fiU">Unité</label><select id="fiU"><option value="g" ${it.unit !== "pc" ? "selected" : ""}>${fgLiquid(it.name) ? "ml" : "g"}</option><option value="pc" ${it.unit === "pc" ? "selected" : ""}>${tSens(fgWord(it.name, 2), "unité")}</option></select></div>
      <div class="grow"><label for="fiP">g par pièce</label><input id="fiP" type="number" inputmode="decimal" value="${esc(it.gPerPc || "")}"></div></div>
      <label for="fiZ">Endroit</label><select id="fiZ">${FG_ZONES.map(([k, ic, l]) => `<option value="${k}" ${(it.zone || "frigo") === k ? "selected" : ""}>${fgZoneNom(ic, l)}</option>`).join("")}</select>
      <label for="fiE">Date (facultatif)</label><input id="fiE" type="date" value="${esc(it.exp || "")}">
      <label for="fiK">Sur le paquet</label><select id="fiK"><option value="dlc" ${fgKind(it) === "dlc" ? "selected" : ""}>${esc(capFr(W.dlc))}</option><option value="ddm" ${fgKind(it) === "ddm" ? "selected" : ""}>${esc(capFr(W.ddm))}</option></select>
      <label for="fiC">Catégorie</label><select id="fiC">${Object.entries(FRIDGE_CATS).map(([k, v]) => `<option value="${k}" ${(it.cat || guessCat(it.name)) === k ? "selected" : ""}>${tSens(v, "rayon")}</option>`).join("")}</select></div>
    <button class="fggo" data-act="fridgeSave" data-v="${esc(it.id)}">Enregistrer</button><button class="fglink fgmidb" data-act="fridgeDel" data-v="${esc(it.id)}">Supprimer (ni mangé, ni jeté)</button>`;
}

// ---------- Ajouter ----------
function fgPageAdd() {
  const q = S.fq || "", res = searchFoods(q).slice(0, 12); S._fres = res;
  return `${fgHead("Frigo", "Ajouter au frigo")}<input type="search" enterkeyhint="search" placeholder="🔍 Chercher un aliment" aria-label="Chercher un aliment" value="${esc(q)}" data-input="fq" id="fgAddQ" autocomplete="off">
    <div class="fgways"><button class="fgway on" data-act="fgFocus"><span aria-hidden="true">🔍</span><b>Chercher</b></button><button class="fgway" data-act="fridgeScan"><span aria-hidden="true">${SCAN_SVG}</span><b>Code-barres</b></button></div>
    <div id="fres">${fridgeResHTML(res, q)}</div>
    <div class="fgc" id="fgoft"${q ? " hidden" : ""}><div class="fgh"><h3>Souvent dans ton frigo</h3></div>${fgOften().map(fgOftenRow).join("")}<p class="fglead c">＋ = ajouté tout de suite, avec la date habituelle</p></div>
    <button class="fglink fgmidb" data-act="fridgeShop">Décrire ou photographier mes courses ›</button>`;
}
function fgOftenRow(h) { const d = fgDraft(h.name, { qty: h.q, unit: h.u, gPerPc: h.gp, cat: h.cat, per100: h.per100, zone: h.z });
  const n = d.exp ? expDays(d) : null, s = d.lvl ? "au placard, sans peser" : `${fgAmt(d.name, d.qty, d.unit)}${n ? ` · dure ≈ ${fgDur(n)}` : ""}`;
  return `<div class="fgline"><button class="fgpickl" data-act="fgPickOften" data-n="${esc(h.name)}" aria-label="${esc(`${h.name}, choisir la quantité et la date`)}">${fgTile(h.name, d.cat)}<span class="grow"><b class="fgn">${esc(h.name)}</b><span class="fgsub">${s}</span></span></button><button class="fgplus" data-act="fgPlus" data-n="${esc(h.name)}" aria-label="${esc(`Ajouter ${h.name}`)}">＋</button></div>`; }
function fridgeResHTML(res, q) { // résultats sous le champ (mis à jour à chaque lettre sans fermer le clavier)
  const o = document.getElementById("fgoft"); if (o) o.hidden = !!q; if (!q) return "";
  const row = (i, n, s, c, mot = n) => `<button class="fgline" data-act="fridgePick" data-i="${i}">${fgTile(n, c)}<span class="grow"><b class="fgn">${esc(mot)}</b>${s ? `<span class="fgsub">${esc(s)}</span>` : ""}</span><span class="fgplus" aria-hidden="true">＋</span></button>`;
  return `<div class="fgc">${row(-1, q, "ajouter tel quel", undefined, recupTel(q))}${res.map((f, i) => row(i, f.name, f.brand || "")).join("")}</div>`;
}

// ---------- la fiche à ajouter (aussi : changer une ligne de « Ranger mes courses ») ----------
function fgChips(d) { // quantités : habituelle, 1 pièce, 500 g
  const L = [], add = (q, u) => { if (q > 0 && !L.some(x => x[0] === q && x[1] === u)) L.push([q, u]); }; if (d.base) add(...d.base); const gp = d.gPerPc || gPerPcOf(d.name);
  if (gp || d.unit === "pc") add(1, "pc"); add(d.cat === "fromage" ? 200 : fgLiquid(d.name) ? 1000 : 500, "g"); return L.slice(0, 3);
}
function fgWhenList(d) { return d.zone === "congel" ? [[30, "1 mois"], [91, "3 mois"], [182, "6 mois"]] : d.lvl ? [[91, "3 mois"], [365, "1 an"]] : [[3, "3 j"], [7, "1 sem."], [30, "1 mois"]]; }
const fgMot = d => d.tape ? recupTel(d.name) : d.name; // un nom tapé par la personne n'est jamais traduit
function fgPageNew(f) {
  const d = f.n, n = d.exp ? expDays(d) : null, W = fgWords(), box = d.cat !== "legume" && d.cat !== "fruit" && d.zone !== "congel";
  const how = d.lvl ? "" : `<h2 class="fglab">Combien ?</h2><div class="fghow">${fgChips(d).map(([q, u]) => fgChip("fgNewQ", q + "|" + u, fgAmt(d.name, q, u), !f.other && d.qty === q && d.unit === u)).join("")}${fgChip("fgNewQ", "autre", "Autre…", f.other)}</div>
    ${f.other ? `<div class="fgother"><input id="fqQ" type="number" inputmode="decimal" min="0" value="${esc(f.txt || "")}" aria-label="Quantité"><select id="fqU" aria-label="Unité">${fgUnits(d.name, false).map(([u, l]) => `<option value="${u}" ${f.u === u ? "selected" : ""}>${l}</option>`).join("")}</select>${f.u === "pc" ? `<input id="fqP" type="number" inputmode="decimal" value="${esc(d.gPerPc || "")}" placeholder="g par pièce" aria-label="Grammes par pièce">` : ""}</div>` : ""}`;
  const pack = !box ? "" : `<h2 class="fglab">Sur le paquet</h2>${fgSeg("fgkind", "fgNewK", [["dlc", capFr(W.dlc)], ["ddm", capFr(W.ddm)]], d.kind, "Sorte de date")}<p class="fglead">${d.kindBy ? "Choisi par toi." : d.kind === "ddm" ? "Déjà choisi pour toi selon l'aliment. Après cette date, c'est souvent encore bon." : "Déjà choisi pour toi selon l'aliment. Après cette date, on ne le mange plus."}</p>`;
  return `<button class="fgback" data-act="fgBack">${tSens(f.shop ? "‹ Ranger mes courses" : "‹ Ajouter", "retour")}</button><div class="fghero"><span class="fgtile xl" aria-hidden="true">${fgIcon(d.name, d.cat)}</span><h1 class="fgn">${esc(fgMot(d))}</h1></div>
    ${how}<h2 class="fglab">Où ?</h2>${fgSeg("fgwhere", "fgNewZ", FG_ZONES.map(([k, ic, l]) => [k, fgZoneNom(ic, l)]), d.zone, "Où ?")}${d.lvl ? pack : ""}
    <h2 class="fglab">${d.lvl ? "Date" : "À finir avant"}</h2><div class="fgc fgdate"><b>${d.exp ? `${d.expAuto ? "≈ " : ""}${fgDurL(Math.max(0, n)) === "0 jours" ? "aujourd'hui" : fgDurL(Math.max(0, n))} · ${fgDay(d.exp)}` : "Pas de date"}</b><span class="fgsub">${d.expAuto ? "Proposé d'après les repères officiels de conservation" : d.exp ? "Choisi par toi" : d.lvl ? "Pas besoin : tu peux laisser vide." : "Regarde sur le paquet, ou laisse vide."}</span></div>
    <div class="fghow fgwhen">${fgWhenList(d).map(([x, l]) => fgChip("fgNewD", x, l, !d.expAuto && n === x)).join("")}${fgChip("fgNewD", "date", "📅 Date exacte", f.cal)}</div>
    ${f.cal ? `<div class="fgother"><input id="fqE" type="date" min="${addDays(todayKey(), -30)}" value="${esc(d.exp || "")}" aria-label="Date exacte"></div>` : ""}${d.lvl ? "" : pack}
    <button class="fggo fgstick" data-act="${f.shop ? "fgStoreSet" : "fridgeQtyGo"}">${f.shop ? "Garder ces choix" : FG_PUT[d.zone]}</button>${f.shop ? `<button class="fglink fgmidb" data-act="fgStoreNo" data-v="${esc(f.shop)}">Ne pas le ranger</button>` : ""}`;
}

// ---------- Ranger mes courses ----------
function fgStoreDraft(s) { return (S.fgSt && S.fgSt[s.id]) || fgDraft(s.name, { qty: +s.got || +s.qty || 1, unit: s.unit === "g" ? "g" : "pc", zone: s.aisle === "surgele" ? "congel" : undefined }); }
function fgPageStore(f) {
  const L = fgToStore(); if (!L.length) return `${fgHead(czTab() === "courses" ? "Courses" : "Frigo", "Ranger mes courses")}<div class="fgc fgmid"><h3>Tout est rangé</h3></div>`;
  return `${fgHead(czTab() === "courses" ? "Courses" : "Frigo", "Ranger mes courses", `${L.length > 1 ? `${L.length} produits cochés au magasin.` : "1 produit coché au magasin."} ${L.some(s => fgStoreDraft(s).exp) ? "Les dates sont proposées : touche une ligne pour changer." : "Touche une ligne pour changer l'endroit ou la date."}`)}
    <div class="fgc">${L.map(s => { const d = fgStoreDraft(s), Z = FG_ZONES.find(z => z[0] === d.zone); return `<button class="fgline" data-act="fgStoreEdit" data-v="${esc(s.id)}">${fgTile(d.name, d.cat)}<span class="grow"><b>${esc(capFr(d.name))} · ${fgAmt(d.name, d.qty, d.unit)}</b><span class="fgsub">${fgZoneNom(Z[1], Z[2])}</span></span>${d.lvl ? `<span class="fgpill gry">plein</span>` : fgPillHTML(d)}</button>`; }).join("")}</div>
    <button class="fggo fgstick" data-act="fgStoreAll">Tout ranger · ${L.length}</button>`;
}

// ---------- restes et préparations ----------
function fgLeftRow(b) {
  const n = b.left, lab = `${fgNum(n)} ${n > 1 ? "portions" : "portion"} · ${nq(b.per.kcal)}\u00a0kcal · ${nq(b.per.p)}\u00a0g\u00a0P`, d = b.exp ? expDays(b) : null, id = esc("b:" + b.id);
  const pill = d == null ? "" : d > 1 && d < 7 ? `<span class="fgpill ${d <= FG_SOON ? "yel" : "grn"}">${JOURS_LONG[parseKey(b.exp).getDay()]}</span>` : fgPillHTML(b);
  return `<div class="fgrow${S.fgOpen && S.fgOpen.id === "b:" + b.id ? " openl" : ""}" data-fgid="${id}" data-nofreeze=""><div class="fgside fgr" aria-hidden="true"><button tabindex="-1" class="ate" data-act="fgLeftAte" data-v="${esc(b.id)}"><i>✓</i>1 portion</button><button tabindex="-1" class="bin" data-act="fgLeftBin" data-v="${esc(b.id)}"><i>🗑</i>${tSens("Jeté", "frigo")}</button></div>
    <div class="fgfront" role="button" tabindex="0" data-act="fgLeftOpen" data-v="${esc(b.id)}" aria-label="${esc(`${platVu(b)}, ${lab}. Ouvrir la fiche`)}"><span class="fgtile" aria-hidden="true">${/curry|riz/i.test(b.name) ? "🍛" : "🍲"}</span><span class="grow"><b class="fgn">${esc(platVu(b))}</b><span class="fgsub">${lab}</span></span>${pill}</div></div>`;
}
function fgPageLeft(f) {
  const b = fgLeft().find(x => x.id === f.id); if (!b) return fgHead("Frigo", "Il n'en reste plus"); const n = Math.min(f.n || 1, b.left), P = [0.5, 1, 2, 3].filter(x => x <= b.left);
  return `<button class="fgback" data-act="fgBack">‹ Frigo</button><div class="fghero"><span class="fgtile xl" aria-hidden="true">🍲</span><div><h1 class="fgn">${esc(platVu(b))}</h1><p class="fglead">${fgNum(b.left)} ${b.left > 1 ? "portions" : "portion"} au frigo${b.date ? ` · préparé ${fgDay(b.date)}` : ""}</p></div></div>
    <h2 class="fglab">Combien de portions ?</h2><div class="fghow">${P.map(x => fgChip("fgLeftN", x, x === 0.5 ? "½" : String(x), x === n)).join("")}</div>
    <p class="fglead">${nq(b.per.kcal == null ? null : b.per.kcal * n)} kcal · ${nq(b.per.p == null ? null : b.per.p * n)} g de protéines · ${nq(b.per.c == null ? null : b.per.c * n)} g de glucides · ${nq(b.per.f == null ? null : b.per.f * n)} g de lipides</p>
    <button class="fggo" data-act="fgLeftEat" data-v="${esc(b.id)}">${FG_MEAL_TXT[fgMeal()]}</button><button class="fgsoft" data-act="fgLeftBin" data-v="${esc(b.id)}">🗑 Jeter ce qui reste</button>
    <p class="fglead c">Les ingrédients ont déjà été retirés du frigo à la préparation : rien n'est compté deux fois.</p>`;
}

// ---------- mon frigo du mois ----------
function fgPageMonth() {
  const M = fgMonth(), mois = k => tSens(parseKey(k + "-01").toLocaleDateString("fr-FR", { month: "long" }), "mois"), mn = mois(M.m), pn = mois(M.pm);
  const title = /^[aeiouâéèêô]/i.test(mn) ? `Mon frigo en ${mn}` : `Mon frigo en ${mn}`, cell = (a, b) => `<div><b>${a}</b><span>${b}</span></div>`;
  if (M.pct == null) return `${fgHead("Frigo", title)}<div class="fgc fgmid"><div class="fgbig" aria-hidden="true">📊</div><h3>Rien à montrer pour l'instant</h3><p class="fglead">Dès que tu finis des produits, ton mois se remplit tout seul.</p></div>`;
  return `${fgHead("Frigo", title)}<div class="fgc fgmonth"><span class="fglead">Mangé à temps</span><strong>${M.pct} %</strong><div class="fgbar2" role="img" aria-label="${M.pct} % mangé à temps"><i style="width:${M.pct}%"></i></div>
      <div class="fgcells">${cell(M.fin, tSens(M.fin > 1 ? "produits finis" : "produit fini", "frigo"))}${cell(M.thrown, `${M.thrown > 1 ? "jetés" : "jeté"}${M.cost.length ? ` · ≈ ${M.cost.map(c => fgMoney(c.v, c.cur)).join(" et ")}` : ""}`)}${M.vs != null ? cell(`${M.vs > 0 ? "+" : M.vs < 0 ? "−" : ""}${Math.abs(M.vs)} %`, `jeté vs ${pn}`) : ""}</div></div>
    ${M.top.length ? `<div class="fgc"><div class="fgh"><h3>Ce qui part le plus souvent</h3></div>${M.top.map(x => `<div class="fgline">${fgTile(x.name)}<span class="grow"><b class="fgn">${esc(platVu(x))}</b><span class="fgsub">${x.n > 1 ? `${x.n} fois ce mois` : "1 fois"}</span></span></div>`).join("")}<p class="fglead">Idée : en prendre moins à la fois, ou congeler la moitié en rentrant des courses.</p></div>` : `<div class="fgc fgmid"><h3>Rien jeté ce mois-ci</h3><p class="fglead">Bravo, tout a été mangé.</p></div>`}
    ${M.cost.length ? `<p class="fglead c">Prix en « ≈ » : ${typeof ppPrice === "function" ? "les prix que tu as notés, sinon les prix moyens de ton pays." : "les prix que tu as notés dans « Budget et prix »."}</p>` : ""}${M.noPrice ? `<p class="fglead c">${M.noPrice > 1 ? `${M.noPrice} produits sans prix, pas comptés dans le total.` : "1 produit sans prix, pas compté dans le total."}</p>` : ""}`;
}
function fgPage3d() { return `${fgHead("Frigo", "Mon frigo en 3D")}<div id="scene3d" class="fg3d"></div><p class="fglead c">Touche un produit pour ouvrir sa fiche.</p>`; }

// ---------- 1re visite, démonstration des gestes, « tu utilises beaucoup ton frigo » ----------
function fgWelcome() {
  const li = (i, t, s) => `<div class="fgline"><span class="fgtile" aria-hidden="true">${i}</span><span class="grow"><b>${t}</b><span class="fgsub">${s}</span></span></div>`;
  return `<div class="fgv fgempty"><div class="fgbig" aria-hidden="true">🧊</div><h1>Ton frigo, relié à ta nutrition</h1><div class="fgc" style="text-align:left">${li("🥗", "Il se vide tout seul", "quand tu notes un repas ou une recette")}${li("🛒", "Ta liste de courses le sait", "ce que tu as déjà est barré")}${li("🍳", "Des idées pour finir", "recettes qui vont avec tes objectifs du jour")}</div>
    <button class="fggo" data-act="fgActivate">Activer mon frigo</button><button class="fglink fgmidb" data-act="fgLater">Plus tard</button></div>`;
}
const FG_TOUR = [["Glisse vers la gauche", "pour dire « mangé » ou « jeté ». Tout au bout = tout mangé."], ["Glisse vers la droite", "pour le congeler : la date se recalcule toute seule."], ["Touche un produit", "pour dire combien tu en as pris, ou changer sa date."]];
function fgTourHTML() {
  const n = S.fgTour, [t, s] = FG_TOUR[n - 1];
  return `<div class="fgv"><div class="fgtop"><h1>Mon frigo</h1></div><p class="fglab">Comment ça marche · ${n} sur 3</p>
    <div class="fgdemo d${n}" aria-hidden="true"><div class="fgside fgl"><span><i>❄️</i>Congeler</span></div><div class="fgside fgr"><span class="ate"><i>✓</i>${tSens("Mangé", "frigo")}</span><span class="bin"><i>🗑</i>${tSens("Jeté", "frigo")}</span></div><div class="fgfront"><span class="fgtile">🥛</span><span class="grow"><b>Yaourt (exemple)</b><span class="fgsub">1 pot</span></span></div><span class="fghand">👆</span></div>
    <div class="fgmid" role="status"><h2>${t}</h2><p class="fglead">${s}</p><div class="fgdots" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i === n ? "on" : ""}"></i>`).join("")}</div></div>
    <div class="fgtwo"><button class="fgsoft" data-act="fgTourEnd">Passer</button><button class="fggo" data-act="fgTourNext">${n < 3 ? "Suivant" : "C'est parti"}</button></div></div>`;
}
function fgWhereRows(o, act) { const row = (k, t, s) => `<button class="fgline" role="checkbox" aria-checked="${!!o[k]}" data-act="${act}" data-k="${k}"><span class="fgbox${o[k] ? " on" : ""}" aria-hidden="true">${o[k] ? "✓" : ""}</span><span class="grow"><b>${t}</b><span class="fgsub">${s}</span></span></button>`;
  return row("jr", "Dans le Journal", "en haut de « Ajouter » quand tu notes un repas") + row("ac", "Sur l'Accueil", "une petite carte, seulement s'il y a quelque chose à finir") + row("notif", "Une notification le matin", inExpo() ? "à l'heure de ton choix" : "à l'heure de ton choix, dans l'app iPhone") + (o.notif ? `<div class="fgother"><label for="fgHour">Heure</label><input id="fgHour" type="time" value="${esc(o.notif)}"></div>` : ""); }
function fgPageRegl() { const c = fgCfg(); return `${fgHead(S.fg.tab === "reglages" ? "Réglages" : "Profil", "Mon frigo", "Les messages du frigo restent dans l'onglet Frigo. Tu veux les voir aussi ailleurs ?")}<div class="fgc fglines">${fgWhereRows({ jr: c.jr, ac: c.ac, notif: c.notif }, "fgRegT")}</div>${c.notif && notifCfg().off ? `<p class="fglead">Toutes les notifications sont coupées dans tes réglages : rien ne partira.</p>` : ""}<button class="fgsoft" data-act="fgTourAgain">Revoir les gestes du frigo</button>`; }
function fgAskHTML() { const o = S.fgAskO = S.fgAskO || { jr: true, ac: false, notif: null };
  return `<div class="fgc fgask"><div class="fgbig sm2" aria-hidden="true">👍</div><h2>Tu utilises beaucoup ton frigo</h2><p class="fglead">Pour ne rien oublier, veux-tu voir les produits à finir aussi ailleurs ?</p>${fgWhereRows(o, "fgAskT")}<div class="fgtwo"><button class="fgsoft" data-act="fgAskNo">Rester ici</button><button class="fggo" data-act="fgAskOk">Valider</button></div><p class="fglead c">Changeable à tout moment dans Réglages › Nutrition › Frigo</p></div>`; }

// ---------- la barre après un geste ----------
function fgBarClose() { const b = document.getElementById("fgbar"); if (b) b.remove(); clearTimeout(S.fgBarT); S.fgUndo0 = null; }
function fgBar(o) { // { title, sub, btns: [[act, texte]], undo: les documents d'avant le geste (fgSnap), … }
  fgBarClose(); $$(".toast").forEach(x => x.remove()); S.fgUndo0 = o; if (o.undo) o.undo = fgSnapEnd(o.undo); const b = document.createElement("div"); b.id = "fgbar"; b.setAttribute("role", "status");
  b.innerHTML = `<div class="fgbh"><span class="grow"><b class="fgn">${esc(o.title)}</b>${o.sub ? `<span>${esc(o.sub)}</span>` : ""}</span><svg class="fgring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle class="t" cx="12" cy="12" r="9"/></svg></div><div class="fgbb">${o.btns.map(([a, t], i) => `<button data-act="${a}" class="${i === 0 && o.btns.length > 1 ? "main" : ""}">${t}</button>`).join("")}</div>`;
  document.body.appendChild(b); let left = FG_BAR, t0 = Date.now(); const go = () => { t0 = Date.now(); b.classList.remove("hold"); clearTimeout(S.fgBarT); S.fgBarT = setTimeout(fgBarClose, left); }, hold = () => { left = Math.max(1200, left - (Date.now() - t0)); clearTimeout(S.fgBarT); b.classList.add("hold"); };
  b.addEventListener("focusin", hold); b.addEventListener("focusout", go); go(); // au clavier ou avec VoiceOver, la barre attend
}
const FG_UNDO = ["fgUndo", "Annuler"];
const fgDay0 = () => "d-" + todayKey();
function fgAfterEat(T, noted, snap) {
  const q = `${T.it.name} · ${fgAmt(T.it.name, T.n, T.it.unit === "pc" ? "pc" : "g")}`;
  fgBar({ title: noted ? `Mangé et noté : ${q}` : `Mangé : ${q}`, btns: noted ? [FG_UNDO] : [["fgNote", "Noter au journal"], FG_UNDO], undo: snap, T });
}

// ---------- actions ----------
Object.assign(ACT, {
  fgBack: () => fgLeave(),
  fgZone: el => { S.fgz = el.dataset.v; S.fgOpen = null; render(); },
  fgFind: () => { S.fgq = S.fgq == null ? "" : null; render(); if (S.fgq != null) { const q = $("#fgq"); if (q) q.focus(); } },
  fgMonth: () => fgGo("mois"), fg3d: () => fgGo("3d"), fgStore: () => { S.fgSt = {}; fgGo("ranger"); },
  fridgeEdit: el => { const o = S.fgOpen; if (o && o.id === el.dataset.v) { S.fgOpen = null; render(); return; } closeSheet(); S.tab = "fridge"; fgGo("item", { id: el.dataset.v }); },
  fgEdit: el => fgGo("edit", { id: el.dataset.v }),
  fridgeSave: el => { const items = clone(fridgeDoc().items || []), it = items.find(i => i.id === el.dataset.v); if (!it) return; const q = parseFloat($("#fiQ").value), e = $("#fiE").value || null, z = $("#fiZ").value;
    if (!(q > 0)) { toast("Mets une quantité au-dessus de 0, ou supprime le produit."); return; }
    const z0 = it.zone || "frigo", ice = z !== z0 && (z === "congel" || z0 === "congel"), mine = e !== (it.exp || null); if (z !== z0) delete it.lvl;
    it.qty = q; it.unit = $("#fiU").value; it.gPerPc = parseFloat($("#fiP").value) || null; it.cat = $("#fiC").value; if (ice) { if (z === "congel") fgToIce(it); else fgOutIce(it, z); } it.zone = z; if (mine) { it.exp = e; delete it.expAuto; } if ((mine || !ice) && (e || it.kind)) it.kind = $("#fiK").value;
    saveFridgeItems(items); S.fg = null; S.fgz = z; window.scrollTo(0, 0); render(); toast(ice && !mine && it.exp ? `Enregistré · à finir avant ${fgDay(it.exp)}` : "Enregistré"); },
  fridgeDel: el => { const it = fgById(el.dataset.v); if (!it) return; const snap = fgSnap("fridge"); saveFridgeItems((fridgeDoc().items || []).filter(i => i.id !== it.id)); S.fg = null; render(); fgBar({ title: `Supprimé : ${it.name}`, btns: [FG_UNDO], undo: snap }); },
  fgHow: el => { const v = el.dataset.v, f = S.fg; if (v === "autre") { f.other = true; const i = fgById(f.id); f.u = f.u || fgUnits(i.name, i.unit === "pc" ? true : undefined)[0][0]; render(); $("#fgHow")?.focus(); } else { f.other = false; f.q = +v; render(); } },
  fgEat: el => fgDo(el.dataset.v, "mange", true), fgThrow: el => fgDo(el.dataset.v, "jete", true),
  // boutons sous la ligne : « Mangé » demande combien (sauf s'il n'y en a qu'un), « Jeté » jette tout ; les deux s'annulent
  fgAte: el => { const i = fgById(el.dataset.v); if (!i) return; if (fgStaple(i) || (i.unit === "pc" && i.qty <= 1)) fgDo(i.id, "mange"); else { S.fgOpen = null; fgGo("item", { id: i.id }); } },
  fgTrash: el => fgDo(el.dataset.v, "jete"),
  fgFreeze: el => { const snap = fgSnap("fridge", "fridgelog"), x = fgFreeze(el.dataset.v); if (!x) return; fgBuzz(); S.fg = null; S.fgOpen = null; S.fgz = "congel"; window.scrollTo(0, 0); render();
    const m = x.exp ? parseKey(x.exp).toLocaleDateString("fr-FR", { month: "long" }) : ""; fgBar({ title: x.exp ? `Congelé : ${x.name} · à manger avant ${m}` : `Congelé : ${x.name}`, sub: "Te rappeler de le sortir la veille ?", btns: [["fgThawDay", "Choisir un jour"], ["fgBarNo", "Non merci"], FG_UNDO], undo: snap, id: x.id }); },
  fgBarNo: () => fgBarClose(),
  fgThaw: el => { const snap = fgSnap("fridge"), x = fgThawed(el.dataset.v); if (!x) return; fgBuzz(); S.fg = null; S.fgz = "frigo"; render(); fgBar({ title: `Au frigo : ${x.name}`, sub: x.exp ? `À finir avant ${fgDay(x.exp)}` : "", btns: [FG_UNDO], undo: snap }); },
  fgThawDay: el => { const id = el.dataset.v || (S.fgUndo0 && S.fgUndo0.id), it = fgById(id); if (!it) return; fgBarClose(); fgGo("sortir", { id }); },
  fgThawSet: el => { const f = S.fg, day = $("#fgThawD")?.value; if (!day || day <= todayKey()) { toast("Choisis un jour à partir de demain."); return; } if (day < fgThawMin()) { toast("Il est plus de 18 h : aucun rappel ne partira pour demain. Sors-le maintenant."); return; } const items = clone(fridgeDoc().items || []), x = items.find(i => i.id === f.id); if (!x) return; x.thaw = day; saveFridgeItems(items);
    fgLeave(); if (inExpo()) { toNative({ type: "notifAsk" }); const off = notifCfg().off; toast(off ? "Jour noté. Les notifications sont coupées : tu ne seras pas prévenu." : `On te prévient la veille de ${fgDay(day)}`); } else toast("Jour noté ici. La notification arrive dans l'app iPhone seulement."); },
  fgThawOff: () => { const items = clone(fridgeDoc().items || []), x = items.find(i => i.id === S.fg.id); if (x) { delete x.thaw; saveFridgeItems(items); } fgLeave(); },
  fgOpened: el => { const snap = fgSnap("fridge"), b = fgById(el.dataset.v), e0 = b && b.exp, x = fgOpenedToday(el.dataset.v); if (!x) return; render(); fgBar({ title: `Ouvert : ${x.name}`, sub: x.exp && x.exp !== e0 ? `Nouvelle date : ${fgDay(x.exp)}` : "La date ne change pas", btns: [FG_UNDO], undo: snap }); },
  fgLvl: el => { const x = fgSetLvl(el.dataset.v, el.dataset.l); if (!x) return; fgBuzz(); render(); if (el.dataset.l === "presque") toast(fgSpare(x) ? `${capFr(x.name)} : il t'en reste un autre au placard` : `${capFr(x.name)} : ajouté à ta liste de courses`); },
  fgUndo: () => { const o = S.fgUndo0; if (!o) return; o.gone = true; fgBarClose(); S.fgWas = null; fgBack0(o.undo); if (o.then) o.then(); render(); toast("Annulé"); },
  fgNote: async () => { const o = S.fgUndo0; if (!o || !o.T || o.busy) return; o.busy = true; const T = o.T, m = fgMeal(); clearTimeout(S.fgBarT); $("#fgbar [data-act=fgNote]")?.setAttribute("disabled", ""); let food = fgFood(T.it);
    if (!food) { toast("Calcul des valeurs…"); try { const x = itemsFromAI(await aiMealText(`${T.g} g de ${T.it.name}`))[0]; if (x) food = { name: T.it.name, per100: x.per100, micro100: x.micro100, src: "ia" }; } catch (e) {}
      if (o.gone || !fgLogItems().some(l => l.id === T.log.id)) return; } // annulé pendant le calcul : rien à noter
    if (S.fgUndo0 === o) fgBarClose(); if (!food) { toast(`Valeurs inconnues pour « ${T.it.name} » : ajoute-le depuis le Journal.`); return; }
    const e = fgNoteFood(food, T.g, m, T.log.id, T.log.day); render(); toast(`Noté : ${T.it.name}, ${r0(e.n.kcal)} kcal`); },
  fgRecipe: el => { S.fg = null; S.kTab = "recettes"; S.czUrgent = true; S.czFirst = el.dataset.v; window.scrollTo(0, 0); render(); },
  // ajouter
  fridgeAddOpen: () => { S.fq = S.fgq || ""; S.fgq = null; closeSheet(); S.tab = "fridge"; fgGo("add"); },
  fgFocus: () => $("#fgAddQ")?.focus(),
  fridgePick: el => { const i = +el.dataset.i, f = i < 0 ? { name: S.fq.trim(), tape: true } : S._fres[i]; if (f && f.name) fgNew(f); },
  fgPickOften: el => { const h = fgOften().find(x => x.name === el.dataset.n); if (h) fgNew({ name: h.name, per100: h.per100, qty: h.q, u: h.u, gp: h.gp, cat: h.cat, zone: h.z }); },
  fgPlus: el => { const h = fgOften().find(x => x.name === el.dataset.n); if (!h) return; const d = fgDraft(h.name, { qty: h.q, unit: h.u, gPerPc: h.gp, cat: h.cat, per100: h.per100, zone: h.z }), snap = fgSnap("fridge", "fridgelog"); fridgeAdd([fgDraftItem(d)]); fgBuzz(); render();
    fgBar({ title: d.lvl ? `Ajouté : ${d.name}` : `Ajouté : ${d.name} · ${fgAmt(d.name, d.qty, d.unit)}`, sub: d.exp && !d.lvl ? `À finir avant ${fgDay(d.exp)}` : "", btns: [FG_UNDO], undo: snap }); },
  fgNewQ: el => { const f = S.fg, d = f.n; if (el.dataset.v === "autre") { f.other = true; f.u = f.u || fgUnits(d.name, false)[0][0]; render(); $("#fqQ")?.focus(); return; } const [q, u] = el.dataset.v.split("|"); f.other = false; d.qty = +q; d.unit = u; render(); },
  fgNewZ: el => { const d = S.fg.n, by = !d.expAuto && d.exp && d.by === "date"; // une date lue sur le paquet reste, « 1 sem. » est recalculé
    d.zone = el.dataset.v; const e = d.exp, k = d.kind; fgDraftDate(d); if (by) { d.exp = e; d.expAuto = false; } if (d.kindBy) d.kind = k; render(); },
  fgNewD: el => { const f = S.fg, d = f.n, v = el.dataset.v; if (v === "date") { f.cal = !f.cal; render(); return; } f.cal = false; d.exp = addDays(todayKey(), +v); d.expAuto = false; d.by = true; render(); },
  fgNewK: el => { const d = S.fg.n; d.kind = el.dataset.v; d.kindBy = true; render(); },
  fridgeQtyGo: () => { const d = fgNewRead(); if (!d) return; const snap = fgSnap("fridge", "fridgelog"); fridgeAdd([fgDraftItem(d)]); S.fg = null; S.fq = ""; S.fgz = d.zone; S.kTab = "frigo"; window.scrollTo(0, 0); render(); fgBar({ title: d.lvl ? `Ajouté : ${fgMot(d)}` : `Ajouté : ${fgMot(d)} · ${fgAmt(d.name, d.qty, d.unit)}`, btns: [["fridgeAddOpen", "Ajouter un autre"], FG_UNDO], undo: snap }); },
  // ranger mes courses
  fgStoreEdit: el => { const s = fgToStore().find(x => x.id === el.dataset.v); if (!s) return; const d = clone(fgStoreDraft(s)); d.base = d.base || [d.qty, d.unit]; fgGo("new", { n: d, shop: s.id }); },
  fgStoreSet: () => { const d = fgNewRead(); if (!d) return; S.fgSt = S.fgSt || {}; S.fgSt[S.fg.shop] = d; fgLeave(); },
  fgStoreNo: el => { saveShop(o => { const x = o.items.find(i => i.id === el.dataset.v); if (x) delete x.tor; }); fgLeave(); },
  fgStoreAll: () => { const L = fgToStore(); if (!L.length) return; const snap = fgSnap("fridge", "fridgelog", "shoplist"), D = L.map(s => fgDraftItem(fgStoreDraft(s))), ids = new Set(L.map(s => s.id)); fridgeAdd(D, "courses");
    saveShop(o => o.items.forEach(x => { if (ids.has(x.id) && x.tor) { delete x.tor; x.rg = todayKey(); } })); D.filter(d => d.lvl).forEach(d => fgShopLow(d, false)); S.fgSt = {}; S.fg = null; S.kTab = "frigo"; S.fgz = "frigo"; window.scrollTo(0, 0); fgBuzz(); render();
    fgBar({ title: D.length > 1 ? `${D.length} produits rangés` : "1 produit rangé", btns: [FG_UNDO], undo: snap }); },
  // restes
  fgLeftOpen: el => { if (S.fgOpen) { S.fgOpen = null; render(); return; } fgGo("reste", { id: el.dataset.v, n: 1 }); },
  fgLeftN: el => { S.fg.n = +el.dataset.v; render(); },
  fgLeftAte: el => fgLeftDo(el.dataset.v, 1, "mange"), fgLeftEat: el => fgLeftDo(el.dataset.v, S.fg.n || 1, "mange"), fgLeftBin: el => fgLeftDo(el.dataset.v, 99, "jete"),
  // activer, gestes, « beaucoup utilisé »
  fgActivate: () => { fgCfgSet({ on: true, look: true, tour: true }); S.fgSeen = false; S.fgTour = 1; window.scrollTo(0, 0); render(); },
  fgLater: () => { fgCfgSet({ on: false }); S.kTab = "recettes"; window.scrollTo(0, 0); render(); toast("Quand tu voudras : onglet Frigo"); },
  fgTourNext: () => { S.fgTour = S.fgTour < 3 ? S.fgTour + 1 : null; render(); }, fgTourEnd: () => { S.fgTour = null; render(); },
  fgAskT: el => { const o = S.fgAskO, k = el.dataset.k; o[k] = k === "notif" ? (o.notif ? null : "08:00") : !o[k]; render(); },
  fgRegl: () => { const t = S.tab === "fridge" ? null : S.tab; closeSheet(); S.tab = "fridge"; S.kTab = "frigo"; S.fgAskO = null; fgGo("regl", { tab: t, from: null }); },
  fgRegT: el => { const k = el.dataset.k, c = fgCfg(), v = k === "notif" ? (c.notif ? null : "08:00") : !c[k]; fgCfgSet({ [k]: v, ask: true }); if (k === "notif" && v) fgNotifAsk(); render(); },
  fgTourAgain: () => { S.fg = null; S.tab = "fridge"; S.kTab = "frigo"; S.fgTour = 1; fgCfgSet({ on: true }); window.scrollTo(0, 0); render(); },
  fgAskNo: () => { S.fgAskO = null; fgCfgSet({ ask: true }); render(); },
  fgAskOk: () => { const o = S.fgAskO || {}; fgCfgSet({ ask: true, jr: !!o.jr, ac: !!o.ac, notif: o.notif || null }); if (o.notif) fgNotifAsk(); else toast("C'est noté"); S.fgAskO = null; render(); },
});
function fgNotifAsk() { if (inExpo()) toNative({ type: "notifAsk" }); toast(notifCfg().off ? "Toutes les notifications sont coupées dans tes réglages : rien ne partira." : inExpo() ? "C'est noté" : "C'est noté. La notification du matin arrive dans l'app iPhone seulement."); }
function fgNew(f) { const d = fgDraft(f.name, { per100: f.per100, micro100: f.micro100, cat: f.cat, qty: f.qty, unit: f.u, gPerPc: f.gp || f.unit || null, zone: f.zone }); d.base = [d.qty, d.unit]; if (f.tape) d.tape = true; /* nom tapé : affiché tel quel, jamais enregistré */ closeSheet(); S.tab = "fridge"; S.kTab = "frigo"; fgGo("new", { n: d }); }
function fgNewRead() { const f = S.fg, d = f.n; if (f.other) { f.txt = $("#fqQ")?.value ?? f.txt; f.u = $("#fqU")?.value || f.u; const v = parseFloat(String(f.txt || "").replace(",", ".")); if (!(v > 0)) { toast("Écris une quantité, ou choisis-en une au-dessus."); return null; } const gp = parseFloat($("#fqP")?.value); if (gp > 0) d.gPerPc = gp; d.unit = f.u === "pc" ? "pc" : "g"; d.qty = f.u === "pc" ? v : Math.round(v * (FG_UK[f.u] || 1) * 10) / 10; }
  const e = $("#fqE"); if (f.cal && e && e.value) { d.exp = e.value; d.expAuto = false; } return d; }
// un geste sur un produit : q = quantité choisie sur la page, sinon tout
function fgDo(id, act, page) {
  const i = fgById(id); if (!i) return; const st = fgStaple(i), q = page && !st ? fgHowQ(i) : null; if (q != null && !(q > 0)) { toast("Écris une quantité."); return; }
  const food = act === "mange" && page && !st ? fgFood(i) : null, snap = fgSnap("fridge", "fridgelog", ...(act === "mange" ? [fgDay0()] : []), ...(st ? ["shoplist"] : [])), T = fgTake(id, q, act); if (!T) return;
  if (food) fgNoteFood(food, T.g, fgMeal(), T.log.id); const buy = st && !fgSpare(T.it); if (st) fgShopLow(T.it, buy);
  fgBuzz(); S.fg = null; S.fgOpen = null; render();
  const a = `${T.it.name} · ${fgAmt(T.it.name, T.n, T.it.unit === "pc" ? "pc" : "g")}`;
  if (st) fgBar({ title: act === "jete" ? `Jeté : ${T.it.name}` : `Fini : ${T.it.name}`, sub: buy ? "Ajouté à ta liste de courses" : "Il t'en reste un autre au placard", btns: [FG_UNDO], undo: snap });
  else if (act === "jete") fgBar({ title: `Jeté : ${a}`, btns: [FG_UNDO], undo: snap }); else fgAfterEat(T, !!food, snap);
}
function fgLeftDo(id, n, act) { const snap = fgSnap("batch", "fridgelog", fgDay0()), T = fgLeftTake(id, n, act, fgMeal()); if (!T) return; fgBuzz(); S.fg = null; S.fgOpen = null; render(); const p = `${fgNum(T.n)} ${T.n > 1 ? "portions" : "portion"}`;
  fgBar({ title: act === "jete" ? `Jeté : ${platVu(T.b)} · ${p}` : `Mangé et noté : ${platVu(T.b)} · ${p}`, sub: T.e ? `${nq(T.e.n.kcal)} kcal · ${nq(T.e.n.p)} g de protéines` : "", btns: [FG_UNDO], undo: snap }); }
// le rappel part la veille à 18 h : après 18 h, il est trop tard pour demain
function fgThawMin() { return addDays(todayKey(), new Date().getHours() >= 18 ? 2 : 1); }
function fgPageThaw(f) { const it = fgById(f.id); if (!it) return fgHead("Frigo", "Ce produit n'est plus là");
  return `${fgHead("Retour", "Quel jour veux-tu le manger ?", `${esc(capFr(it.name))} : on te rappelle de le sortir du congélateur la veille, à 18 h.`)}<div class="fgc"><label for="fgThawD">Jour du repas</label><input id="fgThawD" type="date" min="${fgThawMin()}" value="${esc(it.thaw && it.thaw >= fgThawMin() ? it.thaw : addDays(todayKey(), 2))}"></div>${fgThawMin() > addDays(todayKey(), 1) ? `<p class="fglead">Pour demain, il est trop tard pour un rappel : sors-le maintenant.</p>` : ""}${inExpo() ? "" : `<p class="fglead">Ce navigateur ne peut pas envoyer ce rappel : il arrive dans l'app iPhone.</p>`}${notifCfg().off ? `<p class="fglead">Toutes les notifications sont coupées dans tes réglages : tu ne seras pas prévenu.</p>` : ""}
    <button class="fggo" data-act="fgThawSet">Me le rappeler</button>${it.thaw ? `<button class="fglink fgmidb" data-act="fgThawOff">Enlever le rappel</button>` : ""}`; }

// ---------- saisie sans perdre le clavier ----------
document.addEventListener("input", ev => {
  const el = ev.target;
  if (el.id === "fgq") { S.fgq = el.value; const r = $("#fgres"); if (r) r.innerHTML = fgFindHTML(el.value); }
  else if (el.id === "fgHow") { S.fg.txt = el.value; const i = fgById(S.fg.id), l = $("#fgLeft"); if (i && l) l.textContent = fgLeftTxt(i); }
  else if (el.id === "fqQ" && S.fg) S.fg.txt = el.value;
});
document.addEventListener("change", ev => {
  const el = ev.target; if (!S.fg && el.id !== "fgHour") return;
  if (el.id === "fgHowU") { S.fg.u = el.value; el.blur(); render(); }
  else if (el.id === "fqU") { S.fg.u = el.value; S.fg.txt = $("#fqQ")?.value; el.blur(); render(); }
  else if (el.id === "fqP") { const v = parseFloat(el.value); if (v > 0) S.fg.n.gPerPc = v; }
  else if (el.id === "fqE" && el.value) { const d = S.fg.n; d.exp = el.value; d.expAuto = false; d.by = "date"; el.blur(); render(); }
  else if (el.id === "fgHour" && okH(el.value)) { if (S.fgAskO) S.fgAskO.notif = el.value; else fgCfgSet({ notif: el.value }); }
});

// ---------- branchements ----------
(function () {
  const PAGES = { item: fgPageItem, edit: fgPageEdit, add: fgPageAdd, new: fgPageNew, ranger: fgPageStore, mois: fgPageMonth, "3d": fgPage3d, reste: fgPageLeft, sortir: fgPageThaw, regl: fgPageRegl };
  const vk = viewKitchen, r1_ = render, tab0 = ACT.tab, kt0 = ACT.kTab, sg0 = swipeGo;
  viewKitchen = function () { return S.fg && PAGES[S.fg.p] ? `<div class="fgv fgpage">${PAGES[S.fg.p](S.fg)}</div>` : vk.apply(this, arguments); };
  render = function () {
    if (S.tab !== "fridge") { S.fg = null; S.fgq = null; }
    if (S.tab !== "fridge" || czTab() !== "frigo") { S.fgSeen = false; S.fgLook = false; S.fgWas = null; S.fgOpen = null; S.fgz = null; if (S.tab !== "fridge" || czTab() !== "recettes") S.czFirst = null; }
    return r1_.apply(this, arguments);
  };
  ACT.tab = function () { S.fg = null; S.fgq = null; return tab0.apply(this, arguments); };
  ACT.kTab = function () { S.fg = null; S.fgq = null; return kt0.apply(this, arguments); };
  // glisser l'écran depuis le bord sur une page du frigo = retour (comme sur iPhone), pas l'onglet d'à côté
  swipeGo = function (dir) { if (!(S.tab === "fridge" && S.fg)) return sg0.apply(this, arguments); const a = $("#app"); a.style.transition = "transform .2s ease-out"; a.style.transform = ""; if (dir < 0) fgLeave(); };
  // « Déjà noté depuis le frigo ? » : autour des ajouts d'aliments au journal d'aujourd'hui
  ["selAdd", "itemsAdd", "addFav"].forEach(a => { const f0 = ACT[a]; ACT[a] = function () { if (S.day !== todayKey()) return f0.apply(this, arguments); const D = fgWatch(); try { f0.apply(this, arguments); } finally { D.end(); } }; });
})();
function fgWatch() { // surveille ce que le journal ajoute ; à la fin, pose la question s'il y a un doute
  const k = todayKey(), ids = new Set((day(k).entries || []).map(e => e.id)); S.fgDup = []; const mine = S.fgDup; setTimeout(() => { if (S.fgDup === mine) S.fgDup = null; }, 0); // jamais laissée ouverte par une erreur
  return { end(ask = true) { const H = S.fgDup || []; S.fgDup = null; const N = (day(k).entries || []).filter(e => !ids.has(e.id)); const used = new Set(); H.forEach(h => { h.day = k; const e = N.find(x => x.name === h.name && !used.has(x.id)); if (e) { h.e = e.id; used.add(e.id); } }); if (ask && H.length) { S.fgDupQ = [...(S.fgDupQ || []), ...H]; openSheet(fgDupSheet); } return H; } };
}
// aucun écran n'a prévenu : la question arrive juste après l'ajout en cours (appelé par fgDupHit, frigo.js)
function fgDupLater() { const W = fgWatch(), H = S.fgDup; setTimeout(() => { S.fgDup = H; W.end(); }, 0); }
// app iPhone (pont : add, favAdd, copyGo) : à la fin de l'ajout, une phrase par aliment en double ; la question est posée par l'iPhone (réponse : fgDup)
// un autre jour qu'aujourd'hui : pas de question, on retire simplement
function fgSee(k) { if (k !== todayKey()) { S.fgDup = false; setTimeout(() => { if (S.fgDup === false) S.fgDup = null; }, 0); return () => { S.fgDup = null; return {}; }; } const W = fgWatch(); return () => { const H = window.MUSCU_FGDUP = W.end(false); return H.length ? { dup: H.map(fgDupTxt) } : {}; }; }
function fgDupTxt(q) { const l = fgLogItems().find(x => x.id === q.log); if (!l) return ""; const dt = new Date(l.t), h = `${dt.getHours()} h ${String(dt.getMinutes()).padStart(2, "0")}`, d = /^[aeiouyhàâéèêëîïôöùûü]/i.test(l.name) ? "d'" : "de ";
  if (I18N.chain.length) { const tr = x => i18nTr(x, I18N.chain, I18N.lang, 1), e = (day(l.day).entries || []).find(x => x.id === l.e); return t("Tu as marqué « Mangé » {0} de {1} dans ton frigo à {2}.", tr(fgAmt(l.name, l.g, "g")), platSien(e || { name: l.name, src: l.part ? "batch" : "" }) ? l.name : tr(l.name), new Date(l.t).toLocaleTimeString(I18N.lang, { hour: "numeric", minute: "2-digit" })); } // la langue a son mot de liaison et sa façon d'écrire l'heure
  return `Tu as marqué « Mangé » ${fgAmt(l.name, l.g, "g")} ${d}${l.name} dans ton frigo à ${h}.`; }
function fgDupSheet() {
  const q = (S.fgDupQ || [])[0], txt = q && fgDupTxt(q); if (!txt) return "";
  return `<div class="fgv" data-u="cuisine"><div class="fgbig sm2" aria-hidden="true">🧊</div><h2>Déjà noté depuis le frigo ?</h2><p class="fglead">${esc(txt)}</p><button class="fggo" data-act="fgSame">C'est le même, ne pas recompter</button><button class="fgsoft" data-act="fgOtherMeal">Non, c'est un autre repas</button></div>`;
}
function fgDupNext(same) { const q = (S.fgDupQ || []).shift(); if (q) fgDupAnswer(q, same); if (S.fgDupQ && S.fgDupQ.length) renderSheet(); else { S.fgDupQ = null; closeSheet(); } render(); toast(same ? "Compté une seule fois" : "Noté comme un autre repas"); }
Object.assign(ACT, { fgSame: () => fgDupNext(true), fgOtherMeal: () => fgDupNext(false) });

// ---------- « Dans ton frigo, à finir » en haut de « Ajouter » (Journal), seulement si la personne l'a choisi ----------
(function () {
  const a0 = addSheet;
  addSheet = function () { const h = a0.apply(this, arguments); if (!fgCfg().jr || !S.add || S.add.tab !== "search" || S.add.sel || S.add.items || S.add.q) return h; const c = fgJrHTML(), i = h.indexOf('<div id="qres"'); return c && i > 0 ? h.slice(0, i) + c + h.slice(i) : h; };
})();
function fgJrG(i) { const c = i.cat || guessCat(i.name), all = fgG(i, i.qty); return r0(i.unit === "pc" ? fgG(i, 1) : Math.min(all, c === "viande" || c === "poisson" ? 150 : c === "fromage" ? 30 : 200)); }
function fgJrHTML() {
  const L = fridgeUrgent().map(i => [i, fgFood(i)]).filter(x => x[1]).slice(0, 3); if (!L.length) return "";
  return `<div class="fgc fgjr" data-u="cuisine"><div class="fgh"><h3>🧊 Dans ton frigo, à finir</h3></div>${L.map(([i, f]) => { const g = fgJrG(i), n = scaleNutr(f.per100, g); return `<button class="fgline" data-act="fgJrPick" data-v="${esc(i.id)}">${fgTile(i.name, i.cat)}<span class="grow"><b class="fgn">${esc(i.name)}</b><span class="fgsub">${fgAmt(i.name, g, "g")} · ${r0(n.kcal)} kcal${n.p >= 5 ? ` · ${r0(n.p)} g P` : ""}</span></span>${fgPillHTML(i)}</button>`; }).join("")}<p class="fglead">Ajouté ici = retiré du frigo tout seul, compté une seule fois</p></div>`;
}
ACT.fgJrPick = el => { const i = fgById(el.dataset.v), f = i && fgFood(i); if (!f) return; S.add.sel = Object.assign({}, f, { name: i.name, src: "frigo" }); S.add.g = S.add.baseG = fgJrG(i); renderSheet(); };
