// ===================== RÉCUPÉRER MON HISTORIQUE : ÉCRANS (décision de Vuthy du 23/12/2026, option A + portes de C + reconnaissance de B) =====================
// Profil › Mes données › « Récupérer mon historique ». Un assistant en 3 étapes, un bouton principal par écran :
//  1 « D'où viennent tes séances ? » : liste courte (mode d'emploi de 3 lignes par appli), « Un tableau », « Captures, PDF, notes, carnet » (Pro,
//    écran « Bientôt » pour l'instant). Un fichier reconnu tout seul par ses colonnes saute cette étape.
//  2 « Voici ce qu'on a trouvé » : séances, période, exercices reconnus / à vérifier, unité lue avec un exemple (« C'était en lb ? »),
//    doublons laissés, valeurs bizarres montrées (jamais corrigées en silence). RIEN n'est enregistré avant la fin.
//  3 « Exercices à vérifier » : seulement ceux-là, « nom d'origine → notre exercice », toucher = changer, « Créer le mien ».
//  Résultat : records retrouvés, courbes ; « Annuler cet import » pendant 30 jours (tout le lot d'un coup).
// L'import AJOUTE sans jamais écraser ; chaque séance importée porte imp = id du lot (étiquette « importée » dans l'historique) ;
// tout est en kg pleine précision. Les lots et les choix d'exercices sont gardés dans le document « imports » (synchronisé) :
// { lots: [{ id, at, n, src, ids, cx }], map: { nom normalisé: id } }.
// Portes d'entrée : carte « Retrouve tes records d'avant » sur l'historique vide (ui.js) ; étape « Tu viens d'une autre appli ? »
// prête pour le questionnaire du début (recupEtapeHTML, il n'existe pas encore).
// Dans l'app iPhone (window.MUSCU_IMPORT, posé par l'app) : « Choisir le fichier » ouvre le sélecteur de l'iPhone (message « pickImport ») ;
// l'app décode le fichier et rappelle recupText (pont importText). Tests : dev/testimport.py.
const RECUP_JOURS = 30;
// la liste montrée à la personne (texte d'interface) : nom de l'appli → mode d'emploi pour sortir le fichier
const RECUP_SRC = [
  { k: "a", t: "Strong", sub: "fichier CSV", free: true, how: ["Dans Strong : Profil › ⚙ Réglages › « Export Strong Data » (sur Android : « Export Data »).", "Enregistre le fichier dans Fichiers, ou envoie-le toi par e-mail.", "Reviens ici et choisis ce fichier."] },
  { k: "b", t: "Hevy", sub: "fichier CSV", free: true, how: ["Dans Hevy : Profil › ⚙ Réglages › « Export & Import Data » › « Export Workouts ».", "Enregistre le fichier dans Fichiers, ou envoie-le toi par e-mail.", "Reviens ici et choisis ce fichier."] },
  { k: "c", t: "Une autre appli", sub: "Liftosaur, ou le fichier CSV de ton appli", free: true, how: ["Liftosaur : Me › Import / Export › exporte l'historique en CSV.", "Une autre appli : cherche « Exporter » dans ses réglages et prends le fichier CSV (tableur).", "Choisis-le ici : on le lit, sinon tu nous dis quelle colonne contient quoi."] },
  { k: "t", t: "Un tableau", sub: "Excel, Numbers, Google Sheets : tu choisis les colonnes", free: true, how: ["Une ligne par série (ou par exercice avec un nombre de séries).", "Enregistre-le en CSV : Fichier › Exporter (ou Télécharger) › CSV.", "Choisis-le ici, puis dis-nous quelle colonne contient quoi."] },
  { k: "p", t: "Captures, PDF, notes, carnet", sub: "on lit tes séances pour toi", pro: true },
];
const recupDoc = () => Store.get("imports", {}) || {};
const recupInApp = () => !!(window.MUSCU_IMPORT && window.ReactNativeWebView);
const RECUP_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const recupMois = t => { const d = new Date(t); return `${RECUP_MOIS[d.getMonth()]} ${d.getFullYear()}`; };
const recupDate = t => new Date(t).toLocaleDateString("fr-FR");
const recupPl = (n, a, b) => `${n} ${n > 1 ? b : a}`;
const recupKg = kg => (typeof UNI !== "undefined" && typeof uW === "function" ? UNI.txt(kg, uW()) : `${fmtKg(kg)} kg`);
const recupNum = x => String(Math.round(x * 100) / 100).replace(".", ",");

// ---------- règles qui touchent les données de l'app (exercices, séances déjà là) ----------
// tous les exercices qu'on peut proposer (les nôtres, le catalogue, les perso, les variantes) ; index des noms exacts (FR, EN, synonymes)
function recupItems() {
  if (S.impItems) return S.impItems; const items = typeof exPickItems === "function" ? exPickItems() : Object.values(EX), idx = {};
  items.forEach(x => [x.name, ...(x.en || []), ...(x.syn || [])].forEach(n => { const k = IMP.norm(n); if (k && !(k in idx)) idx[k] = x.id; }));
  return (S.impItems = { items, idx, byId: Object.fromEntries(items.map(x => [x.id, x])) });
}
const recupExists = id => !!(id && (EX[id] || customEx()[id] || recupItems().byId[id]));
// nom d'origine → { id, sure } : choix déjà fait lors d'un import d'avant, table des noms courants, nom exact ; sinon une proposition à vérifier
function recupMatch(name) {
  const n = IMP.norm(name), I = recupItems(), mem = (recupDoc().map || {})[n];
  if (mem && recupExists(mem) && !customEx()[mem]?.deleted) return { id: mem, sure: true };
  const t = IMP.tableId(name); if (t && recupExists(t)) return { id: t, sure: true };
  if (I.idx[n] && !customEx()[I.idx[n]]?.deleted) return { id: I.idx[n], sure: true };
  const b = IMP.norm(String(name).replace(/\([^)]*\)/g, " ")); if (b !== n && I.idx[b]) return { id: I.idx[b], sure: false };
  const sug = typeof exSuggest === "function" ? exSuggest(I.items, name, typeof exUseStats === "function" ? exUseStats() : {}) : null;
  return { id: sug ? sug.id : null, sure: false };
}
const recupExName = id => (recupItems().byId[id] || getEx(id)).name;
// les séances du fichier, avec l'unité choisie ; doublons et valeurs bizarres
function recupPlan() {
  const I = S.imp, ws = IMP.group(I.R.sets, { flip: I.flip }), starts = workouts().filter(w => !w.live && w.start).map(w => w.start);
  const dup = new Set(IMP.dups(ws, starts)), add = ws.filter(w => !dup.has(w)), weird = IMP.weird(add);
  const names = []; add.forEach(w => w.ex.forEach(e => { if (!names.includes(e.name)) names.push(e.name); }));
  I.map = I.map || {}; names.forEach(n => { if (!I.map[n]) I.map[n] = recupMatch(n); });
  return (I.plan = { ws, add, dup: [...dup], weird, names });
}

// ---------- écrans ----------
function recupHead(step, back) {
  const bars = [1, 2, 3].map(k => `<i class="${k <= step ? "on" : ""}"></i>`).join("");
  return `${statusBanner()}<div class="row imphd" style="gap:6px;align-items:center"><button class="ghost amback" data-act="${back}" aria-label="Retour">‹</button><h1 style="margin:0">Récupérer</h1></div>
    <div class="impbars" aria-label="Étape ${Math.min(step, 3)} sur 3">${bars}</div>`;
}
const recupFileBtn = (label, cls) => recupInApp() ? `<button class="${cls || ""}" style="width:100%" data-act="recupPick">${label}</button>`
  : `<label class="btn ${cls || ""}" style="display:block;text-align:center">${label}<input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain,text/tab-separated-values" data-recup="file" hidden></label>`;
function viewRecup() {
  const I = S.imp || (S.imp = { step: 1 });
  const body = I.step === "bientot" ? recupBientotHTML() : I.step === "cols" ? recupColsHTML() : I.step === 2 ? recupStep2HTML() : I.step === 3 ? recupStep3HTML() : I.step === 4 ? recupDoneHTML() : recupStep1HTML();
  return `<div class="imp" data-u="muscu">${body}</div>`;
}
function recupStep1HTML() {
  const I = S.imp;
  const rows = RECUP_SRC.map(s => { const on = I.open === s.k;
    const badge = s.pro ? `<span class="impbadge pro">PRO</span>` : s.free ? `<span class="impbadge">GRATUIT</span>` : "";
    return `<div class="impsrc${on ? " on" : ""}"><button class="prow-in impsrcrow" data-act="recupSrc" data-v="${s.k}" aria-expanded="${on}"><span class="impic">${s.pro ? "✦" : s.k === "t" ? "▦" : s.k === "c" ? "＋" : esc(s.t[0])}</span>
      <span class="grow"><span class="b sm" style="display:block">${esc(s.t)}</span><span class="xs mut">${esc(s.sub)}</span></span>${badge}<span class="mut">${on ? "⌄" : "›"}</span></button>
      ${on && s.how ? `<div class="imphow"><ol>${s.how.map(h => `<li class="sm">${esc(h)}</li>`).join("")}</ol>${recupFileBtn("Choisir le fichier")}</div>` : ""}</div>`; }).join("");
  return `${recupHead(1, "recupBack")}<h2 class="imph">D'où viennent tes séances ?</h2><p class="xs mut impsub">Choisis ton ancienne appli : on te dit en 3 lignes comment sortir le fichier. Rien n'est effacé : on ajoute à ton historique.</p>
    <div class="plist impsrcs">${rows}</div>
    ${I.err ? `<div class="card imperr" role="alert"><b class="sm">${esc(I.err)}</b>${I.errSub ? `<p class="xs mut" style="margin:4px 0 0">${esc(I.errSub)}</p>` : ""}</div>` : ""}
    <p class="xs mut c" style="margin:14px 0 6px">Tu as déjà ton fichier ? On le reconnaît tout seul.</p>${recupFileBtn("Choisir mon fichier", "sec")}`;
}
function recupBientotHTML() {
  return `${recupHead(1, "recupHome")}<h2 class="imph">Captures, PDF, notes, carnet <span class="impbadge pro">PRO</span></h2>
    <div class="card"><p class="sm" style="margin:0 0 6px"><b>Bientôt.</b> Cette façon de récupérer tes séances n'est pas encore prête.</p>
    <p class="xs mut" style="margin:0">En attendant : si ton ancienne appli sait sortir un fichier, choisis-la dans la liste. Un tableau marche aussi.</p></div>
    <button class="sec" style="width:100%;margin-top:10px" data-act="recupHome">Retour à la liste</button>`;
}
// « Un tableau » : quelle colonne contient quoi (proposé d'après les noms des colonnes)
function recupColsHTML() {
  const I = S.imp, R = I.R, c = I.cols || {}, ex1 = R.rows[0] || [];
  const opt = (k) => `<select data-recup="col" data-k="${k}" aria-label="Colonne ${esc(IMP.FIELDS.find(f => f[0] === k)[1])}"><option value="">—</option>${R.hdr.map((h, i) => `<option value="${i}" ${c[k] === i ? "selected" : ""}>${esc(h || `Colonne ${i + 1}`)}${ex1[i] ? ` · ${esc(String(ex1[i]).slice(0, 18))}` : ""}</option>`).join("")}</select>`;
  const row = ([k, l]) => `<label class="impcol"><span class="sm b">${esc(l)}${k === "date" || k === "exercice" ? " *" : ""}</span>${opt(k)}</label>`;
  const main = IMP.FIELDS.filter(f => ["date", "exercice", "charge", "reps", "seance"].includes(f[0])), more = IMP.FIELDS.filter(f => !main.includes(f));
  const ok = IMP.colsOk(c);
  return `${recupHead(1, "recupHome")}<h2 class="imph">Quelle colonne contient quoi ?</h2><p class="xs mut impsub">On a deviné d'après les noms des colonnes de « ${esc(I.file || "ton fichier")} » : corrige si besoin. Une ligne = une série.</p>
    <div class="card impcols">${main.map(row).join("")}<details${more.some(f => c[f[0]] != null) ? " open" : ""}><summary class="xs mut">Autres colonnes (heure, unité, nombre de séries, durée…)</summary>${more.map(row).join("")}</details></div>
    ${ok ? "" : `<p class="xs imperrtxt" role="alert">Il faut au moins la date, l'exercice et un chiffre (charge, reps, durée ou distance).</p>`}
    <button style="width:100%;margin-top:10px" data-act="recupColsOk" ${ok ? "" : "disabled"}>Continuer</button>`;
}
function recupStep2HTML() {
  const I = S.imp, P = I.plan || recupPlan(), add = P.add, n = add.length;
  const sure = P.names.filter(x => I.map[x] && I.map[x].sure).length, todo = P.names.length - sure;
  const known = I.R.reader !== "tableau";
  if (!n) return `${recupHead(2, "recupHome")}<h2 class="imph">Voici ce qu'on a trouvé</h2>
    <div class="card"><p class="sm" style="margin:0">${P.dup.length ? `Les ${recupPl(P.dup.length, "séance de ce fichier est", "séances de ce fichier sont")} déjà dans ton historique : rien à ajouter.` : "On n'a trouvé aucune séance avec une date et des chiffres dans ce fichier."}</p></div>
    <button class="sec" style="width:100%;margin-top:10px" data-act="recupHome">Choisir un autre fichier</button>`;
  const t0 = add[0].start, t1 = add[n - 1].start, per = recupMois(t0) === recupMois(t1) ? `en ${recupMois(t0)}` : `de ${recupMois(t0)} à ${recupMois(t1)}`;
  // unité : un exemple concret, pris sur l'exercice le plus fréquent (sa série la plus lourde)
  const cnt = {}; add.forEach(w => w.ex.forEach(e => { cnt[e.name] = (cnt[e.name] || 0) + e.sets.length; }));
  const exs = add.flatMap(w => w.ex).filter(e => e.sets.some(s => s._raw > 0)).sort((a, b) => cnt[b.name] - cnt[a.name]);
  const top = exs[0], ss = top ? top.sets.filter(s => s._raw > 0).sort((a, b) => b._raw - a._raw)[0] : null, ui = IMP.unitInfo(I.R.sets), u = ss ? ss._u : "kg";
  const exTxt = ss ? `${esc(top.name)} ${recupNum(ss._raw)}${u === "lb" ? " lb" : ""} × ${ss.r || 0}${u === "lb" ? ` = ${recupNum(ss.w)} kg` : ""}` : "";
  const unitCard = ss ? `<div class="card impline"><span class="impic2" aria-hidden="true">⚖️</span><p class="sm" style="margin:0">Poids lus en <b>${u === "lb" ? "lb" : "kg"}</b>${ui.said && !I.flip ? " (écrit dans le fichier)" : ""} (ex. : ${exTxt}). <button class="linkbtn" data-act="recupFlip">${u === "lb" ? "C'était en kg ?" : "C'était en lb ?"}</button></p></div>` : "";
  const dupCard = P.dup.length ? `<div class="card impline"><span class="impic2" aria-hidden="true">↺</span><p class="sm" style="margin:0"><b>${recupPl(P.dup.length, "séance est", "séances sont")}</b> déjà dans ton historique : on les laisse, pas de doublon.</p></div>` : "";
  const W = P.weird, wtxt = x => x.why === "date" ? `séance « ${esc(x.w.name)} » datée du ${recupDate(x.w.start)}` : `${esc(x.e.name)} ${x.why === "charge" ? recupKg(x.s.w) : x.why === "reps" ? `${x.s.r} reps` : x.why === "duree" ? `${Math.round(x.s.sec / 60)} min` : `${recupNum(x.s.km)} km`} (${recupDate(x.w.start)})`;
  const weirdCard = W.length ? `<div class="card impline impweird"><span class="impic2" aria-hidden="true">?</span><div class="grow"><p class="sm" style="margin:0"><b>${recupPl(W.length, "valeur bizarre", "valeurs bizarres")}</b> (${wtxt(W[0])}) : on te ${W.length > 1 ? "les" : "la"} montre, on ne corrige rien tout seul.</p>
      ${W.length > 1 ? `<details><summary class="xs mut">Voir ${W.length > 1 ? "les " + W.length : ""}</summary><ul class="xs">${W.slice(0, 30).map(x => `<li>${wtxt(x)}</li>`).join("")}</ul></details>` : ""}
      <div class="segtabs impseg" role="radiogroup" aria-label="Valeurs bizarres"><button role="radio" aria-checked="${!I.weirdSkip}" class="${I.weirdSkip ? "" : "on"}" data-act="recupWeird" data-v="0">Les ajouter telles quelles</button><button role="radio" aria-checked="${!!I.weirdSkip}" class="${I.weirdSkip ? "on" : ""}" data-act="recupWeird" data-v="1">Les laisser de côté</button></div></div></div>` : "";
  const nSets = add.reduce((a, w) => a + w.ex.reduce((b, e) => b + e.sets.length, 0), 0), nWu = add.reduce((a, w) => a + w.ex.reduce((b, e) => b + e.sets.filter(s => s.wu).length, 0), 0);
  const skipped = I.R.sets.filter(s => !IMP.useful(s)).length;
  return `${recupHead(2, "recupHome")}${known ? `<p class="xs impok">✓ Fichier reconnu</p>` : ""}<h2 class="imph">Voici ce qu'on a trouvé</h2>
    <div class="imphero"><div class="imphn">${recupPl(n, "séance", "séances")}</div><div class="xs imphp">${per} · ${recupPl(nSets, "série", "séries")}${nWu ? ` dont ${nWu} d'échauffement` : ""}</div>
      <div class="imptiles"><div><b>${P.names.length}</b><span>exercice${P.names.length > 1 ? "s" : ""}</span></div><div><b>${sure}</b><span>reconnu${sure > 1 ? "s" : ""}</span></div><div><b>${todo}</b><span>à vérifier</span></div></div></div>
    ${unitCard}${dupCard}${weirdCard}
    ${skipped ? `<p class="xs mut" style="margin:6px 4px">${recupPl(skipped, "ligne sans date ou sans chiffre est laissée", "lignes sans date ou sans chiffre sont laissées")} de côté.</p>` : ""}
    <p class="xs mut c" style="margin:12px 0 6px">Rien n'est encore ajouté.</p><button style="width:100%" data-act="recupNext">Continuer</button>`;
}
function recupExRow(name, i) {
  const m = S.imp.map[name], to = m.create ? `<span class="impnew">＋ Créer le mien</span>` : m.id ? `<b class="sm">${esc(recupExName(m.id))}</b>` : `<span class="impnew">＋ Créer le mien</span>`;
  return `<button class="prow-in impex" data-act="recupEx" data-v="${i}"><span class="grow xs mut impfrom">${esc(name)}</span><span class="mut" aria-hidden="true">→</span><span class="grow impto">${to}</span></button>`;
}
function recupStep3HTML() {
  const I = S.imp, P = I.plan, names = P.names, todo = names.map((n, i) => [n, i]).filter(([n]) => !I.map[n].sure), ok = names.map((n, i) => [n, i]).filter(([n]) => I.map[n].sure);
  return `${recupHead(3, "recupBack2")}<h2 class="imph">${todo.length ? recupPl(todo.length, "exercice à vérifier", "exercices à vérifier") : "Tous tes exercices sont reconnus"}</h2>
    <p class="xs mut impsub">${todo.length ? "On a proposé les nôtres. Touche une ligne pour changer, ou garde tout." : "Tu peux quand même changer une ligne."}</p>
    ${todo.length ? `<div class="plist">${todo.map(([n, i]) => recupExRow(n, i)).join("")}</div>` : ""}
    ${ok.length ? `<details class="impok2"${todo.length ? "" : " open"}><summary class="xs mut">Voir les ${recupPl(ok.length, "reconnu", "reconnus")}</summary><div class="plist">${ok.map(([n, i]) => recupExRow(n, i)).join("")}</div></details>` : ""}
    <p class="xs mut c" style="margin:12px 0 6px">${recupPl(P.add.length, "séance sera ajoutée", "séances seront ajoutées")} à ton historique, avec l'étiquette « importée ».</p>
    <button style="width:100%" data-act="recupAdd">Ajouter à mon historique</button>`;
}
// feuille « changer l'exercice » : recherche dans tout le catalogue, ou « Créer le mien »
function recupExSheet() {
  const I = S.imp, name = I.plan.names[I.exAt], m = I.map[name];
  if (I.exCreate) {
    const sug = m.id && !m.create ? m.id : (recupMatch(name).id || null);
    return `<div><h2 style="margin:0 0 4px">Créer « ${esc(name)} »</h2><p class="xs mut" style="margin:0 0 12px">Il sera dans tes exercices, avec son historique. Il travaille surtout :</p>
      ${sug ? `<button class="sec" style="width:100%;margin-bottom:8px" data-act="recupCreate" data-v="like">Comme ${esc(recupExName(sug))}</button>` : ""}
      <div class="chips">${EX_GROUPS.map(g => `<button class="chip" data-act="recupCreate" data-v="${g.key}">${esc(g.label)}</button>`).join("")}</div>
      <button class="ghost" style="width:100%;margin-top:12px" data-act="recupExBack">Retour</button></div>`;
  }
  return `<div><h2 style="margin:0 0 2px">${esc(name)}</h2><p class="xs mut" style="margin:0 0 10px">C'est lequel chez nous ?</p>
    <input id="impq" placeholder="Cherche un exercice" autocomplete="off" data-recup="q" value="${esc(I.q || "")}">
    <div class="wmenu impres" id="impres" style="margin-top:6px">${recupResHTML()}</div>
    <button class="sec" style="width:100%;margin-top:10px" data-act="recupExNew">＋ Créer « ${esc(name)} »</button>
    <button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button></div>`;
}
function recupResHTML() {
  const I = S.imp, name = I.plan.names[I.exAt], q = (I.q || "").trim() || String(name).replace(/\([^)]*\)/g, " ");
  const list = exSearch(recupItems().items, { q, tab: "all" }, typeof exUseStats === "function" ? exUseStats() : {}).slice(0, 25);
  const cur = I.map[name] && I.map[name].id;
  return list.length ? list.map(x => `<button data-act="recupExPick" data-v="${esc(x.id)}" class="${x.id === cur ? "on" : ""}">${esc(x.name)}${x.sub ? ` <span class="xs mut">· ${esc(x.sub)}</span>` : ""}${x.id === cur ? " ✓" : ""}</button>`).join("")
    : `<p class="xs mut">Rien trouvé : essaie un autre mot, ou crée le tien.</p>`;
}
function recupDoneHTML() {
  const L = S.imp.done || {};
  return `<div class="impdone"><h2 class="c" style="margin:6px 0 0">C'est fait</h2><div class="impcup" aria-hidden="true">🏆</div>
    <div class="imphn c" style="color:var(--txt)">${recupPl(L.n || 0, "séance ajoutée", "séances ajoutées")}</div>
    <p class="xs mut c" style="margin:4px 12px 14px">Tes records et tes courbes sont recalculés. Chaque séance porte la petite étiquette « importée ».</p>
    <div class="plist"><button class="prow-in" data-act="recupRecs"><span aria-hidden="true">🏆</span><span class="grow"><span class="sm b" style="display:block">${L.rec ? recupPl(L.rec, "record retrouvé", "records retrouvés") : "Tes records sont recalculés"}</span>${L.recEx ? `<span class="xs mut">dont ${esc(L.recEx)}</span>` : ""}</span><span class="mut">›</span></button>
      <button class="prow-in" data-act="recupCurves"><span aria-hidden="true">📈</span><span class="grow sm b">Voir mes courbes</span><span class="mut">›</span></button></div></div>
    <button class="linkbtn imperrtxt" style="display:block;margin:18px auto 8px" data-act="recupUndo" data-v="${esc(L.id || "")}">Annuler cet import (possible ${RECUP_JOURS} jours)</button>
    <button style="width:100%" data-act="recupSeeHist">Voir mon historique</button>`;
}
// porte d'entrée (option C) : carte sur l'historique vide (ui.js, sessionsListHTML)
const recupEmptyHTML = () => `<div class="imphero impempty" data-u="muscu"><div class="b">Retrouve tes records d'avant</div><p class="xs">Ajoute le fichier de ton ancienne appli : tes séances, records et courbes arrivent ici.</p><button class="imponhero" data-act="recupGo" data-v="hist">Récupérer mon historique</button></div>`;
// porte d'entrée (option C) : l'étape « Tu viens d'une autre appli ? », prête pour le questionnaire du début (il n'existe pas encore)
const recupEtapeHTML = () => `<div class="msetape" data-u="muscu"><h2 class="mstitre">Tu viens d'une autre appli ?</h2><p class="xs mut mssub">On récupère tes anciennes séances pour garder tes records.</p>
  <div class="msq" role="list">${[["a", "Oui, Strong"], ["b", "Oui, Hevy"], ["t", "Oui, une autre / un tableau"], ["", "Non, je commence ici"]].map(([k, l]) => `<button class="msqopt" data-act="recupEtape" data-v="${k}">${esc(l)}</button>`).join("")}</div></div>`;
// Profil › Mes données : l'entrée et le dernier import qu'on peut encore annuler
function recupProfilHTML() {
  const now = Date.now(), L = (recupDoc().lots || []).filter(l => !l.undone && now - l.at < RECUP_JOURS * 864e5).slice(-1)[0];
  return `<button class="sec" style="width:100%;margin-top:8px" data-act="recupGo" data-v="profile">Récupérer mon historique</button>
    ${L ? `<p class="xs mut" style="margin:6px 0 0">Import du ${recupDate(L.at)} : ${recupPl(L.n, "séance", "séances")}. <button class="linkbtn" data-act="recupUndo" data-v="${esc(L.id)}">Annuler cet import</button></p>` : ""}`;
}

// ---------- lire un fichier ----------
function recupText(text, name) {
  const I = S.imp || (S.imp = { step: 1 }); I.file = name || ""; I.err = I.errSub = null; I.map = null; I.plan = null; I.flip = false; I.weirdSkip = false; S.impItems = null;
  const t = String(text || "");
  if (/^\s*[{[]/.test(t) && typeof DON !== "undefined" && DON.unpack(t)) { I.err = "C'est une sauvegarde de l'app"; I.errSub = "Pour la remettre : Profil › Mes données › « Restaurer »."; I.step = 1; S.tab = "recup"; render(); return false; }
  const R = IMP.read(t); R._text = t; I.R = R; // le texte reste en mémoire le temps de l'assistant (relire le tableau avec d'autres colonnes)
  if (R.ok && R.reader !== "tableau") { I.step = 2; recupPlan(); } // fichier reconnu tout seul : l'étape 1 est sautée (même si une autre appli était choisie)
  else if ((R.hdr || []).length >= 2 && R.rows.length) { I.cols = R.reader === "tableau" ? Object.assign({}, R.cols) : IMP.guessCols(R.hdr); I.step = "cols"; }
  else { I.step = 1; I.err = "On n'a pas pu lire ce fichier"; I.errSub = "Choisis le fichier CSV (tableur) sorti de ton appli. Un PDF ou une capture : bientôt."; }
  S.tab = "recup"; S.sheet = null; window.scrollTo(0, 0); render(); return true;
}
function recupReadFile(f) {
  if (!f) return; if (f.size > 30 * 1024 * 1024) { toast("Fichier trop gros (plus de 30 Mo)"); return; }
  const r = new FileReader(); r.onload = () => recupText(IMP.decode(new Uint8Array(r.result)), f.name); r.onerror = () => toast("Fichier illisible"); r.readAsArrayBuffer(f);
}

// ---------- ajouter à l'historique (en une fois), annuler ----------
// écrit plusieurs documents d'un coup (null = retiré), marqués à synchroniser ; même chemin que « Restaurer » (donnees.js, donWrite) :
// un seul enregistrement sur l'appareil quand le stockage le permet, sinon document par document
function recupPut(docs) {
  const ids = Object.keys(docs), now = Date.now();
  if (!Store.meta || typeof Store.persist !== "function") { ids.forEach(k => (docs[k] == null ? Store.del(k) : Store.set(k, docs[k]))); return; }
  ids.forEach(k => { Store.docs[k] = docs[k]; Store.meta.upd[k] = now; Store.meta.dirty[k] = true; });
  Store.persist(); Store.emit(); if (typeof Sync !== "undefined") Sync.soon();
}
function recupCommit() {
  const I = S.imp, P = I.plan, lot = "imp-" + uid(), now = Date.now(), ids = [], cx = [], idOf = {};
  const doc = clone(recupDoc()) || {}; doc.map = Object.assign({}, doc.map || {}); doc.lots = (doc.lots || []).slice();
  P.names.forEach(n => {
    const m = I.map[n]; let id = m.id;
    if (m.create) { const c = m.create, like = c.like || null, grp = EX_GROUPS.find(g => g.key === c.grp);
      const r = saveCustomEx({ name: String(n).slice(0, 80), like: like || undefined, prim: like ? undefined : [(grp || EX_GROUPS[0]).muscles[0]] });
      id = r.id || null; if (id) cx.push(id); }
    else if (/^v_/.test(id) && !EX[id] && !customEx()[id] && typeof ensureVariant === "function") id = ensureVariant(id, id) || id;
    idOf[n] = id; if (id) doc.map[IMP.norm(n)] = id;
  });
  const skip = I.weirdSkip ? new Set(P.weird.filter(x => x.s).map(x => x.s)) : new Set(), skipW = I.weirdSkip ? new Set(P.weird.filter(x => !x.s).map(x => x.w)) : new Set();
  const taken = new Set(Object.keys(Store.docs)), put = {};
  P.add.forEach(w => { if (skipW.has(w)) return;
    const ex = w.ex.map(e => ({ id: idOf[e.name], sets: e.sets.filter(s => !skip.has(s)).map(s => { const o = Object.assign({}, s); delete o._n; delete o._u; delete o._raw; delete o._d; return o; }) })).filter(e => e.id && e.sets.length);
    if (!ex.length) return;
    let t = w.start, k = "w-" + t; while (taken.has(k) || put[k]) { t++; k = "w-" + t; } // jamais par-dessus une séance déjà là
    put[k] = { name: String(w.name).slice(0, 80), start: w.start, end: Math.max(w.start, w.end || w.start), ex, warm: {}, notes: String(w.notes || "").slice(0, 2000), imp: lot }; ids.push(k); });
  doc.lots.push({ id: lot, at: now, n: ids.length, src: I.R.reader, ids, cx });
  recupPut(Object.assign({}, put, { imports: doc }));
  // records retrouvés : exercices dont la meilleure série (1RM estimé) vient de cet import
  let rec = 0, recEx = "", recN = -1; [...new Set(Object.values(idOf).filter(Boolean))].forEach(id => { if (mtOf(id) !== "wr") return;
    let best = null, bw = null; exerciseHistory(id, null, null, true).forEach(h => h.sets.forEach(s => { const v = e1rm(s); if (!s.wu && v > 0 && (!best || v > best.v)) { best = { v, s }; bw = h.wid; } }));
    if (best && put[bw]) { rec++; const n = ids.reduce((a, k) => a + (put[k].ex.some(e => e.id === id) ? 1 : 0), 0); if (n > recN) { recN = n; recEx = `${getEx(id).name} ${recupKg(best.s.w)}`; } } });
  S.impItems = null; I.done = { id: lot, n: ids.length, rec, recEx }; I.step = 4;
  return I.done;
}
function recupUndoGo(id) {
  const doc = clone(recupDoc()) || {}, L = (doc.lots || []).find(l => l.id === id); if (!L) return 0;
  const now = Date.now(), gone = Object.keys(Store.docs).filter(k => k.startsWith("w-") && Store.docs[k] && Store.docs[k].imp === id), out = {};
  gone.forEach(k => { out[k] = null; });
  // exercices créés par cet import : retirés s'ils ne servent plus nulle part (leurs séances viennent de partir)
  const used = new Set(); Object.keys(Store.docs).forEach(k => { const w = Store.docs[k]; if (k.startsWith("w-") && w && !(k in out)) (w.ex || []).forEach(e => used.add(e.id)); });
  const prog = clone(Store.get("program", {})); let pc = false;
  (L.cx || []).forEach(c => { if (!used.has(c) && prog.customEx && prog.customEx[c]) { prog.customEx[c] = Object.assign({}, prog.customEx[c], { deleted: true }); pc = true; } });
  if (pc) out.program = prog;
  Object.keys(doc.map || {}).forEach(k => { if ((L.cx || []).includes(doc.map[k])) delete doc.map[k]; });
  L.undone = now; out.imports = doc; recupPut(out);
  S.impItems = null; return gone.length;
}

Object.assign(ACT, {
  recupGo: el => { S.imp = { step: 1, from: (el && el.dataset && el.dataset.v) || "profile" }; S.impItems = null; S.sheet = null; S.tab = "recup"; window.scrollTo(0, 0); render(); },
  recupEtape: el => { const k = el.dataset.v; if (!k) { toast("D'accord : tu commences ici"); return; } S.imp = { step: 1, open: k, from: "profile" }; S.tab = "recup"; render(); },
  recupBack: () => { const f = S.imp && S.imp.from; S.imp = null; if (f === "hist") ACT.tab({ dataset: { v: "progress", sub: "seances" } }); else ACT.tab({ dataset: { v: "profile" } }); },
  recupHome: () => { const I = S.imp || {}; S.imp = { step: 1, from: I.from, open: I.open }; window.scrollTo(0, 0); render(); },
  recupBack2: () => { S.imp.step = 2; window.scrollTo(0, 0); render(); },
  recupSrc: el => { const I = S.imp, k = el.dataset.v; I.err = null; if (k === "p") { I.step = "bientot"; render(); return; } I.open = I.open === k ? null : k; I.src = k; render(); },
  recupPick: () => { if (recupInApp()) window.ReactNativeWebView.postMessage(JSON.stringify({ type: "pickImport" })); },
  recupFlip: () => { const I = S.imp; I.flip = !I.flip; recupPlan(); render(); },
  recupWeird: el => { S.imp.weirdSkip = el.dataset.v === "1"; render(); },
  recupColsOk: () => { const I = S.imp; if (!IMP.colsOk(I.cols)) return; const R = IMP.read(I.R._text, I.cols); R._text = I.R._text; I.R = R; I.map = null; I.step = 2; recupPlan(); window.scrollTo(0, 0); render(); },
  recupNext: () => { S.imp.step = 3; window.scrollTo(0, 0); render(); },
  recupEx: el => { const I = S.imp; I.exAt = +el.dataset.v; I.q = ""; I.exCreate = false; openSheet(recupExSheet); setTimeout(() => { const q = document.getElementById("impq"); if (q && !("ontouchstart" in window)) q.focus(); }, 50); },
  recupExPick: el => { const I = S.imp, n = I.plan.names[I.exAt]; I.map[n] = { id: el.dataset.v, sure: true }; closeSheet(); render(); },
  recupExNew: () => { S.imp.exCreate = true; openSheet(recupExSheet); },
  recupExBack: () => { S.imp.exCreate = false; openSheet(recupExSheet); },
  recupCreate: el => { const I = S.imp, n = I.plan.names[I.exAt], m = I.map[n], v = el.dataset.v;
    const like = v === "like" ? (m.id && !m.create ? m.id : recupMatch(n).id) : null;
    I.map[n] = { id: null, sure: true, create: like ? { like } : { grp: v } }; I.exCreate = false; closeSheet(); render(); },
  recupAdd: () => { const I = S.imp, at = I.plan.names.findIndex(n => !I.map[n].id && !I.map[n].create); // pas de proposition : la personne choisit (rien d'inventé)
    if (at >= 0) { toast(`Choisis d'abord pour « ${I.plan.names[at]} »`); ACT.recupEx({ dataset: { v: String(at) } }); return; }
    recupCommit(); window.scrollTo(0, 0); render(); },
  recupRecs: () => { S.imp = null; S.progSub = "records"; S.recTab = "moi"; ACT.tab({ dataset: { v: "progress", sub: "exos" } }); S.progSub = "records"; render(); },
  recupCurves: () => { S.imp = null; S.progSub = null; ACT.tab({ dataset: { v: "progress", sub: "exos" } }); },
  recupSeeHist: () => { S.imp = null; S.progSub = null; S.progCal = false; ACT.tab({ dataset: { v: "progress", sub: "seances" } }); },
  recupUndo: el => { const id = el.dataset.v, L = (recupDoc().lots || []).find(l => l.id === id); if (!L || L.undone) return;
    openSheet(() => `<div><h2 style="margin:0 0 4px">Annuler cet import ?</h2><p class="sm" style="margin:0 0 6px">Les ${recupPl(L.n, "séance importée", "séances importées")} le ${recupDate(L.at)} seront retirées de ton historique, avec leurs records.</p>
      <p class="xs mut" style="margin:0 0 12px">Tes autres séances ne bougent pas. Tu pourras refaire l'import avec le même fichier.</p>
      <div class="row" style="gap:8px"><button class="sec grow" data-act="closeSheet">Garder</button><button class="grow" style="background:var(--red);color:#fff" data-act="recupUndoOk" data-v="${esc(id)}">Retirer</button></div></div>`); },
  recupUndoOk: el => { const n = recupUndoGo(el.dataset.v); closeSheet(); S.imp = null; toast(`Import annulé : ${recupPl(n, "séance retirée", "séances retirées")}`); if (S.tab === "recup") ACT.tab({ dataset: { v: "profile" } }); else render(); },
});
if (typeof NAV_OF !== "undefined") NAV_OF.recup = "home";
// fichier choisi (web), colonnes du tableau, recherche d'un exercice
document.addEventListener("change", ev => { const el = ev.target; if (!el || !el.dataset) return;
  if (el.dataset.recup === "file") { const f = el.files && el.files[0]; el.value = ""; recupReadFile(f); }
  else if (el.dataset.recup === "col" && S.imp) { const k = el.dataset.k, I = S.imp; I.cols = Object.assign({}, I.cols); if (el.value === "") delete I.cols[k]; else I.cols[k] = +el.value; render(); } });
document.addEventListener("input", ev => { const el = ev.target; if (!el || !el.dataset || el.dataset.recup !== "q" || !S.imp) return; S.imp.q = el.value; const r = document.getElementById("impres"); if (r) r.innerHTML = recupResHTML(); });
