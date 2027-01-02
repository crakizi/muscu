// ===================== RECETTES PERSO =====================
const recipes = () => Store.get("recipes", { items: [] }).items || [];
function recipeTotals(r) {
  const t = { g: 0, n: {}, micro: {} };
  (r.ings || []).forEach(i => { t.g += +i.g || 0; NUTR_KEYS.forEach(k => t.n[k] = (t.n[k] || 0) + (i.per100?.[k] || 0) * (+i.g || 0) / 100);
    Object.entries(i.micro100 || {}).forEach(([m, v]) => t.micro[m] = (t.micro[m] || 0) + (+v || 0) * (+i.g || 0) / 100); });
  return t;
}
function recipeAsFood(r) {
  const t = recipeTotals(r); const g = r.cookedG || t.g || 1; const per100 = {}; NUTR_KEYS.forEach(k => per100[k] = (t.n[k] || 0) / g * 100);
  const micro100 = {}; Object.entries(t.micro).forEach(([m, v]) => micro100[m] = v / g * 100);
  return { name: r.name, per100, micro100, unit: Math.round(g / (r.portions || 1)), src: "recette", recipeId: r.id };
}
// ---- noms de plats à l'écran : ce que la personne a écrit n'est jamais traduit (affichage seulement, jamais dans un champ, une clé ou une comparaison) ----
// Une recette a toujours un nom écrit par une personne. Une ligne du journal, un repas de Ma semaine ou une préparation le disent par leur
// marque ou par l'identifiant de la recette (une idée gardée a un « : » dans le sien) ; sans marque, le nom est comparé à ses recettes et préparations.
const motVu = x => typeof I18N !== "undefined" && I18N.chain.length ? recupTel(x == null ? "" : x) : String(x == null ? "" : x); // comme frMot (friends.js), qui n'existe pas sans Amis
function platApp(n) { if (!platApp.n) { platApp.n = new Set(FOODS_BASE.map(f => f.name)); platApp.v = Math.max(...FOODS_BASE.map(f => f.name.split(", ").length)); } return platApp.n.has(n); }
function platSien(x) {
  if (!x || !x.name) return false; if (x.sien != null) return x.sien;
  if (x.kind === "perso" || x.src === "recette" || x.osrc === "recette") return true;
  const id = x.recipeId || x.rid, prep = b => b.recipeId ? !String(b.recipeId).includes(":") : !b.used && !b.pm; if (id) return !String(id).includes(":");
  if (x.left != null && x.portions != null) return prep(x); if (x.kind === "idee") return false;
  const bs = Store.get("batch", { items: [] }).items || []; // mangé depuis une préparation : elle peut avoir été supprimée depuis ; « pm » = préparée pour un repas de Ma semaine
  if (x.src === "batch" || x.osrc === "batch") { const b = bs.filter(b => b.name === x.name); return b.length ? b.some(prep) : recipes().some(r => r.name === x.name) || (!x.pm && !czRecipes().some(r => r.kind === "idee" && r.name === x.name)); } // plus de préparation : sa recette, ou l'idée gardée, dit encore qui a écrit le nom
  return !platApp(x.name) && (recipes().some(r => r.name === x.name) || bs.some(b => b.name === x.name && prep(b)));
}
const platVu = x => platSien(x) ? motVu(x.name) : String((x && x.name) || "");
// repas favori : « Favori » et la proposition de l'app (« Poulet, Riz ») se traduisent, aliment par aliment ; le reste est écrit par la personne
function favVu(f) {
  const nom = String(f.name || ""), es = f.entries || []; if (nom === "Favori" || !I18N.chain.length) return nom;
  for (let n = Math.min(3, es.length); n > 0; n--) if (es.slice(0, n).map(e => e.name).join(", ") === nom) return es.slice(0, n).map(platVu).join(", ");
  const out = [], P = nom.split(", "); for (let i = 0; i < P.length;) { let j = Math.min(P.length, i + (platApp(""), platApp.v)); while (j > i + 1 && !platApp(P.slice(i, j).join(", "))) j--; const m = P.slice(i, j).join(", "); out.push(platApp(m) ? m : motVu(m)); i = j; }
  return out.join(", ");
}
function recipesTabHTML() {
  const nj = new Map(recipes().map(r => [r, pnJuge(r)])), rang = r => nj.get(r).al.length ? 2 : nj.get(r).av.length ? 1 : 0, rs = recipes().slice().sort((a, b) => rang(a) - rang(b)); // allergies et exclusions : visibles, en bas
  return `<button class="sec" style="width:100%;margin-bottom:10px" data-act="recNew">+ Créer une recette</button>
    ${rs.length ? rs.map(r => { const f = recipeAsFood(r); return `<div class="entry">${dishImg(r.name, { ings: (r.ings || []).map(i => i.name) })}<div class="grow" data-act="recPick" data-v="${esc(r.id)}"><div class="b">${esc(motVu(r.name))}</div><div class="xs mut">${esc(r.portions || 1)} portion(s) · ${r0(f.per100.kcal * f.unit / 100)} kcal et P ${r0(f.per100.p * f.unit / 100)} g par portion${typeof czAvail === "function" ? (A => A.n ? ` · ${A.have}/${A.n} au frigo` : "")(czAvail(r.ings)) : ""}</div>${rang(r) ? `<div class="xs smwarn">${esc(pnRaison(nj.get(r)))}</div>` : ""}</div><button class="ghost small" data-act="recEdit" data-v="${esc(r.id)}">✎</button></div>`; }).join("")
      : `<p class="mut sm">Aucune recette. Crée tes plats habituels une fois (ex. ton batch de riz-poulet), puis ajoute-les en 1 clic en choisissant le nombre de portions.</p>`}`;
}
function recipePortionSheet(id) {
  return () => {
    const r = recipes().find(x => x.id === id); if (!r) return ""; const f = recipeAsFood(r); const p = S.recPortions || 1; const g = Math.round(f.unit * p);
    return `<div class="row between"><h2>${esc(motVu(r.name))}</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
      ${dishImg(r.name, { ings: (r.ings || []).map(i => i.name), size: "wide" })}
      <label>Nombre de portions</label><div class="stepper"><button data-act="recP" data-v="-0.5">−</button><input id="recPIn" type="number" step="0.5" value="${p}" data-input="recP"><button data-act="recP" data-v="0.5">+</button></div>
      <p class="sm" id="recPInfo"><b>${r0(f.per100.kcal * g / 100)} kcal</b> · P ${r1(f.per100.p * g / 100)} g · G ${r1(f.per100.c * g / 100)} g · L ${r1(f.per100.f * g / 100)} g · ${g} g</p>
      <button style="width:100%" data-act="recAdd" data-v="${esc(id)}">Ajouter à ma journée</button>`;
  };
}
function recipeEditSheet() {
  const R = S.rec; const t = recipeTotals(R); const res = R.q ? searchFoods(R.q).slice(0, 8) : []; S._recRes = res;
  return `<div class="row between"><h2>${R.id ? "Modifier" : "Nouvelle"} recette</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    ${recPhotoBox(R)}
    <label>Nom</label><input id="recName" value="${esc(R.name)}" placeholder="ex. Batch riz poulet curry">
    <div class="row"><div class="grow"><label>Nombre de portions</label><input id="recPortions" type="number" step="1" value="${esc(R.portions || 1)}"></div><div class="grow"><label>Poids cuit total (g, facultatif)</label><input id="recCooked" type="number" value="${esc(R.cookedG || "")}" placeholder="si tu pèses le plat fini"></div></div>
    <h3 style="margin-top:12px">Ingrédients (poids cru)</h3>
    ${(R.ings || []).map((i, k) => `<div class="entry"><div class="grow sm">${esc(i.name)}</div><input type="number" value="${r0(i.g)}" style="width:76px" data-input="recG" data-i="${k}"><span class="xs mut">g</span><button class="danger small" data-act="recDelIng" data-v="${k}">✕</button></div>`).join("") || `<p class="mut sm">Aucun ingrédient.</p>`}
    <p class="xs b">Total : ${r0(t.n.kcal || 0)} kcal · P ${r0(t.n.p || 0)} g · G ${r0(t.n.c || 0)} g · L ${r0(t.n.f || 0)} g · ${r0(t.g)} g</p>
    <input placeholder="Ajouter un ingrédient (ex. riz cru, poulet…)" value="${esc(R.q || "")}" data-input="recQ" autocomplete="off">
    <div id="recRes">${res.map((f, k) => `<div class="entry" data-act="recAddIng" data-i="${k}"><span class="sm">${esc(f.name)}</span><span class="mut">+</span></div>`).join("")}</div>
    <details style="margin-top:8px"><summary class="sm" style="color:var(--acc)">Ou décris la recette</summary><textarea id="recAi" placeholder="ex. 500 g de riz cru, 800 g de blanc de poulet, 1 brique de lait de coco, 2 c. à soupe de curry"></textarea><button class="small" style="margin-top:6px" data-act="recAiGo" ${S.busy.rec ? "disabled" : ""}>${S.busy.rec ? '<span class="spin"></span>' : "Analyser les ingrédients"}</button></details>
    <div class="row" style="margin-top:14px">${R.id ? `<button class="danger grow" data-act="recDel">Supprimer</button>` : ""}<button class="grow" data-act="recSave">Enregistrer la recette</button></div>`;
}
// La photo de sa recette (rangement du 31/12, maquettes 16 et 17 du 3e tour) : la grande case en haut ouvre le menu normal du
// téléphone (prendre une photo ou choisir dans ses photos). Sans photo à soi, c'est la photo de base de l'app qui reste.
// Sa photo remplace la photo de base partout où le plat s'affiche ; elle est redessinée sur le téléphone (≤ 900 px), donc sans
// position ni autre information cachée, et reste sur le téléphone. Pas de photo prise sur un site.
const recPhKey = R => dishKey(R && R.name);
const recPhMine = R => !!(R && R.id && R._name0 && DI.src[dishKey(R._name0)] === "Moi" && !R._phRm);
function recPhotoBox(R) {
  const url = R._ph ? R._ph.url : recPhMine(R) ? DI.urls[dishKey(R._name0)] : "";
  return `<label class="dimg dimg-wide recph${url ? "" : " recph-vide"}" role="button" tabindex="0">${url ? `<img src="${esc(url)}" alt="La photo de ta recette">`
    : `<span class="recph-in"><span class="recph-ic" aria-hidden="true">📷</span><b>Ajouter une photo</b></span>`}<input type="file" accept="image/*" data-recph hidden></label>
    ${url ? `<div class="row" style="justify-content:center;margin:-2px 0 6px"><button class="sec small" data-act="recPhRm">Retirer ma photo</button></div>` : ""}`;
}
async function recPhSave(R) { // à l'enregistrement : la photo nouvelle, retirée, ou déplacée si le nom a changé. Faux = pas pu être gardée (l'ancienne reste).
  const k = recPhKey(R), k0 = R._name0 ? dishKey(R._name0) : "", seul = !recipes().some(x => x.id !== R.id && dishKey(x.name) === k0); // une photo par nom de plat : elle reste si une autre recette porte encore l'ancien nom
  const garde = (blob, it) => diPut(it).then(ok => { if (!ok) throw 0; diRevoke(k); DI.urls[k] = URL.createObjectURL(blob); DI.src[k] = "Moi"; DI.state[k] = "ok"; }); let bon = true;
  const forget = key => { diRevoke(key); delete DI.urls[key]; delete DI.src[key]; delete DI.state[key]; return diMoiDel(key).catch(() => {}); };
  try {
    if (R._lit) { await R._lit.catch(() => {}); await 0; await 0; if (R._phKo) bon = false; } // photo choisie juste avant « Enregistrer »
    const it0 = k0 ? await diGet(k0) : null, own0 = !!it0 && it0.src === "Moi"; // lu dans la mémoire du téléphone : juste aussi après un redémarrage
    if (R._ph) { await garde(R._ph.blob, { key: k, blob: R._ph.blob, src: "Moi", name: R.name, t: Date.now() }); if (own0 && k0 !== k && seul) await forget(k0); }
    else if (own0 && R._phRm) await forget(k0);
    else if (own0 && k0 !== k) { const la = await diGet(k); if (!la || la.src !== "Moi") { await garde(it0.blob, Object.assign({}, it0, { key: k, name: R.name })); if (seul) await forget(k0); } } // le nouveau nom a déjà sa photo : aucune des deux n'est effacée
  } catch (e) { bon = false; }
  if (R._ph) URL.revokeObjectURL(R._ph.url); return bon;
}
document.addEventListener("change", async ev => {
  const inp = ev.target; if (!inp || !inp.matches || !inp.matches("[data-recph]") || !S.rec) return;
  const f = inp.files && inp.files[0]; inp.value = ""; if (!f) return;
  if (!/^image\//.test(f.type) || f.size > 30 * 1048576) { toast("Choisis une photo"); return; }
  saveRecipeFromForm(); const R = S.rec, lit = diShrink(f); R._lit = lit; const blob = await lit; if (R._lit !== lit) return; R._lit = null; // R : la recette de cette photo, même si une autre est ouverte entre-temps ; recSave attend _lit
  R._phKo = !blob || blob === f; if (R._phKo) { toast("Cette photo ne peut pas être lue"); return; } // jamais le fichier d'origine (il peut contenir le lieu)
  if (R._ph) URL.revokeObjectURL(R._ph.url); R._ph = { blob, url: URL.createObjectURL(blob) }; R._phRm = false; if (S.rec === R && S.sheet === recipeEditSheet && !R._go) { saveRecipeFromForm(); renderSheet(); }
});
function saveRecipeFromForm() {
  const R = S.rec; R.name = ($("#recName")?.value || R.name || "").trim(); R.portions = Math.max(1, parseFloat($("#recPortions")?.value) || R.portions || 1); R.cookedG = parseFloat($("#recCooked")?.value) || null;
}
// ===================== COPIER UN AUTRE JOUR =====================
// Retire du frigo ce qui y est pour des lignes de journal copiées. Recette perso → ses ingrédients au prorata ;
// portion de batch → rien (déjà retiré à la préparation). Renvoie le nombre d'aliments retirés.
function entriesConsume(es) {
  let out = 0;
  (es || []).forEach(e => {
    if (e.src === "batch" || !(+e.g > 0)) return;
    const r = e.src === "recette" ? recipes().find(x => x.name === e.name) : null;
    if (e.ings && e.ings.length) out += smRetire(e.ings).out; // repas de Ma semaine : ses ingrédients
    else if (r) { const frac = e.g / (r.cookedG || recipeTotals(r).g || e.g); (r.ings || []).forEach(i => { if (fridgeConsume(i.name, i.g * frac)) out++; }); }
    else if (fridgeConsume(e.name, +e.g)) out++;
  });
  return out;
}
function copyDaySheet() {
  const k = S.copyFrom || addDays(S.day, -1); const es = suCopyable(day(k).entries); // sans les compléments cochés (complements.js)
  if (!S.copySel || S.copySelDay !== k) { S.copySel = es.map(() => true); S.copySelDay = k; }
  return `<div class="row between"><h2>Copier depuis un autre jour</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    <div class="row"><button class="sec small" data-act="copyNav" data-v="-1">‹</button><input type="date" id="copyDate" value="${k}" max="${todayKey()}" style="text-align:center"><button class="sec small" data-act="copyNav" data-v="1">›</button></div>
    ${es.length ? es.map((e, i) => `<label class="entry" style="cursor:pointer;margin:0;color:var(--txt);font-size:15px"><span><input type="checkbox" style="width:auto;margin-right:8px" data-act="copyChk" data-v="${i}" ${S.copySel[i] ? "checked" : ""}>${esc(platVu(e))} <span class="xs mut">${esc(e.g)} g${e.meal ? " · " + esc(e.meal) : ""}</span></span><span class="b">${nq(e.n.kcal)}</span></label>`).join("")
      : `<p class="mut sm">Rien de noté le ${fmtDay(k)}.</p>`}
    ${es.length ? `<button style="width:100%;margin-top:10px" data-act="copyGo">Copier ${S.copySel.filter(Boolean).length} aliment(s) vers ${S.day === todayKey() ? "aujourd'hui" : fmtDay(S.day)}</button>` : ""}`;
}
// ===================== RÉCUPÉRATION DES MUSCLES =====================
// Charge = séries dures (principal 1, secondaire 0,5) qui décroît avec le temps (récupération ~48-72 h selon le volume).
function muscleFatigue() {
  const now = Date.now(); const f = {}; Object.keys(MUSCLES).forEach(m => f[m] = 0);
  workouts().forEach(w => { const h = (now - (w.end || w.start)) / 3600000; if (h > 120 || w.live) return; const decay = Math.exp(-h / 30);
    (w.ex || []).forEach(e => { const n = workSets(e).length; if (!n) return; const x = getEx(e.id);
      if (noMuscleLoad(x)) return; // étirements et cardio : pas de fatigue musculaire (comme le volume, 30/11)
      x.prim.forEach(m => f[m] = (f[m] || 0) + n * decay); x.sec.forEach(m => f[m] = (f[m] || 0) + n * 0.5 * decay); }); });
  const rec = {}; Object.keys(f).forEach(m => rec[m] = Math.max(0, Math.min(1, 1 - f[m] / 6))); return rec; // 1 = récupéré
}
// couleurs de récupération = jetons --rec-* du design system (anciennes couleurs si ?ds=0) ; format « rgb(...) » accepté par le SVG et par Three.js
const recColor = r => r >= 0.85 ? dsColor("--rec-ok", "#22c55e") : r >= 0.6 ? dsColor("--rec-near", "#eab308") : r >= 0.35 ? dsColor("--rec-mid", "#f97316") : dsColor("--rec-low", "#ef4444");
function recoveryCardHTML() {
  const rec = muscleFatigue(); const colors = {}; Object.entries(rec).forEach(([m, r]) => colors[m] = recColor(r));
  const groupRec = {}; Object.entries(rec).forEach(([m, r]) => { const g = MUSCLES[m][1]; groupRec[g] = Math.min(groupRec[g] ?? 1, r); });
  const tired = Object.entries(groupRec).filter(([g, r]) => r < 0.6).sort((a, b) => a[1] - b[1]);
  const P = program(); const score = n => { const ids = (P[n]?.ex || []).flatMap(id => getEx(id).prim); return ids.length ? ids.reduce((s, m) => s + rec[m], 0) / ids.length : null; };
  const best = Object.keys(P).map(n => [n, score(n)]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1])[0];
  return `<div class="card"><h2>Récupération des muscles</h2>
    <div style="max-width:300px;margin:auto;cursor:pointer" data-act="bodyRecovery">${bodyThumbHTML({ colors })}</div>
    <div class="row" style="justify-content:center;gap:8px;margin-top:6px"><button class="sec small" data-act="bodyRecovery">Voir en 3D</button><button class="sec small" data-act="bodyAtlas">Anatomie 3D</button></div>
    <div class="row xs" style="gap:10px;justify-content:center;margin:6px 0"><span><b style="color:var(--rec-ok,#22c55e)">●</b> récupéré</span><span><b style="color:var(--rec-near,#eab308)">●</b> presque</span><span><b style="color:var(--rec-mid,#f97316)">●</b> fatigué</span><span><b style="color:var(--rec-low,#ef4444)">●</b> à reposer</span></div>
    ${tired.length ? `<p class="sm">À laisser reposer : <b>${tired.map(([g, r]) => `${g} (${Math.round(r * 100)} %)`).join(", ")}</b></p>` : `<p class="sm">Tous tes muscles sont récupérés 💪</p>`}
    ${best && typeof progNext !== "function" ? `<div class="reco good sm">Séance conseillée aujourd'hui : <b>${esc(best[0])}</b> (muscles récupérés à ${Math.round(best[1] * 100)} %)</div>` : ""}
    <p class="xs mut">Estimation à partir de tes séries des 5 derniers jours (muscle principal = 1 série, secondaire = ½) ; récupération d'environ 48 à 72 h selon le volume.</p></div>`;
}
const RECIPE_ACT = {
  recNew: () => { S.rec = { name: "", portions: 4, ings: [], q: "" }; openSheet(recipeEditSheet); },
  recEdit: el => { const r = recipes().find(x => x.id === el.dataset.v); if (!r) return; S.rec = Object.assign({ q: "", _name0: r.name }, clone(r));
    openSheet(recipeEditSheet); },
  recPhRm: () => { saveRecipeFromForm(); const R = S.rec; if (R._ph) { URL.revokeObjectURL(R._ph.url); R._ph = null; } else R._phRm = true; renderSheet(); },
  recAddIng: el => { saveRecipeFromForm(); const f = S._recRes[+el.dataset.i]; if (f.src === "off" && f.barcode && !myFoods()["bc" + f.barcode]) saveMyFood(f); /* son étiquette (allergènes) reste connue */ S.rec.ings.push(Object.assign({ name: f.name, g: f.unit || 100, per100: f.per100, micro100: f.micro100 || null }, f.allergens ? { allergens: f.allergens } : {})); S.rec.q = ""; renderSheet(); },
  recDelIng: el => { saveRecipeFromForm(); S.rec.ings.splice(+el.dataset.v, 1); renderSheet(); },
  recAiGo: async () => { const txt = $("#recAi").value.trim(); if (!txt) return; saveRecipeFromForm(); S.busy.rec = true; renderSheet();
    try { const r = await aiMealText(txt + " (ingrédients CRUS d'une recette, donne les valeurs pour 100 g crus)"); itemsFromAI(r).forEach(x => S.rec.ings.push({ name: x.name, g: x.grams, per100: x.per100, micro100: x.micro100 })); } catch (e) { toast(aiErr(e)); }
    S.busy.rec = false; renderSheet(); },
  recSave: async () => { if (S.rec && S.rec._go) return; saveRecipeFromForm(); const R = S.rec; if (!R.name || !R.ings.length) { toast("Donne un nom et au moins un ingrédient"); return; }
    const doc = clone(Store.get("recipes", { items: [] })); doc.items = doc.items || []; R._go = true; const item = { id: R.id || (R.id = uid()), name: R.name, portions: R.portions, cookedG: R.cookedG, ings: R.ings };
    const i = doc.items.findIndex(x => x.id === item.id); if (i >= 0) doc.items[i] = item; else doc.items.unshift(item); Store.set("recipes", doc);
    const bon = await Promise.race([recPhSave(R), new Promise(r => setTimeout(() => r(false), 5000))]); // la photo d'abord : la liste ne fabrique pas une image à sa place
    toast(bon ? "Recette enregistrée" : "La photo n'a pas pu être gardée sur ce téléphone"); if (S.rec !== R || S.sheet !== recipeEditSheet) return; S.add.tab = "recipes"; openSheet(addSheet); },
  recDel: () => { const R0 = recipes().find(x => x.id === S.rec.id), k0 = R0 ? dishKey(R0.name) : ""; // sa photo part avec elle, sauf si une autre recette porte le même nom
    if (k0 && !recipes().some(x => x.id !== R0.id && dishKey(x.name) === k0)) diGet(k0).then(it => { if (it && it.src === "Moi") { diRevoke(k0); delete DI.urls[k0]; delete DI.src[k0]; delete DI.state[k0]; return diMoiDel(k0); } }).catch(() => {});
    const doc = clone(Store.get("recipes", { items: [] })); doc.items = (doc.items || []).filter(x => x.id !== S.rec.id); Store.set("recipes", doc); S.add.tab = "recipes"; openSheet(addSheet); },
  recPick: el => { S.recPortions = 1; openSheet(recipePortionSheet(el.dataset.v)); },
  recP: el => { S.recPortions = Math.max(0.5, (parseFloat($("#recPIn")?.value) || 1) + +el.dataset.v); renderSheet(); },
  recAdd: el => { const r = recipes().find(x => x.id === el.dataset.v); if (!r) return; const f = recipeAsFood(r); const p = parseFloat($("#recPIn")?.value) || S.recPortions || 1; const g = f.unit * p;
    updDay(d => d.entries.push(makeEntry(f, g, S.add?.meal || ""))); const frac = g / (r.cookedG || recipeTotals(r).g || g); (r.ings || []).forEach(i => fridgeConsume(i.name, i.g * frac));
    toast(`${motVu(r.name)} ajouté (${p} portion${p > 1 ? "s" : ""})`); closeSheet(); },
  copyOpen: () => { S.copyFrom = addDays(S.day, -1); S.copySel = null; openSheet(copyDaySheet); },
  copyNav: el => { const k = addDays(S.copyFrom || addDays(S.day, -1), +el.dataset.v); if (k > todayKey()) return; S.copyFrom = k; S.copySel = null; renderSheet(); },
  copyGo: () => { const es = suCopyable(day(S.copyFrom).entries).filter((e, i) => S.copySel[i]); updDay(d => es.forEach(e => d.entries.push(Object.assign(clone(e), { id: uid(), t: Date.now() })))); const out = entriesConsume(es); toast(`${es.length} aliment(s) copié(s)` + (out ? ` · ${out} retiré(s) du frigo` : "")); closeSheet(); }
};
