// ===================== CE QUE LE COACH SAIT DE TON SPORT (25/12/2026, choix de Vuthy : ne demander que ce qui manque) =====================
//  · le niveau (profile().level, 1 à 3, lu par userLevel) sera demandé au questionnaire du début ; en attendant, il se règle dans Profil ;
//  · les séances (profile().trSplit) viennent du programme choisi, sauf si la personne écrit autre chose ;
//  · les autres sports (profile().trSports : tableau, vide = aucun) : une seule question, à la première ouverture du coach, avec « Passer ».
// Pas de question si on connaît déjà la réponse (sport noté ces 4 semaines), si l'app sert à la nutrition seule, ou si l'analyse est coupée.
// Test : dev/testmonsport.py.
const MSP_SPORTS = ["Course", "Foot", "Vélo", "Natation", "Padel", "Danse", "Yoga", "Randonnée"];
const MSP_SPLITS = ["Corps entier", "Haut / bas", "Push pull legs", "Un muscle par jour"];
const mspSet = o => Store.set("profile", Object.assign({}, Store.get("profile", {}), o));
const mspDraw = () => (S.sheet ? renderSheet() : render());
function mspAsk() {
  const p = profile();
  return !p.trAsked && p.trSports === undefined && appMode() !== "nutri" && !iaSports() && (typeof ACCORD === "undefined" || ACCORD.ok());
}
const mspDraft = () => S.msp || (S.msp = { sp: iaSportsDits() || [], none: Array.isArray(profile().trSports) && !profile().trSports.length });
function mspChips() {
  const d = mspDraft(), chip = (l, on, act) => `<button class="chip ${on ? "on" : ""}" data-act="${act}" data-v="${esc(l)}" aria-pressed="${on}">${esc(l)}</button>`;
  return `<div class="chips mspc" role="group" aria-label="Autres sports">${[...MSP_SPORTS, ...d.sp.filter(x => !MSP_SPORTS.includes(x))].map(l => chip(l, d.sp.includes(l), "mspTog")).join("")}<button class="chip" data-act="mspAdd" aria-expanded="${!!d.add}">+ Ajouter</button>${chip("Aucun", d.none, "mspNone")}</div>
    ${d.add ? `<div class="row" style="gap:8px;margin-top:10px"><input id="mspIn" class="grow" maxlength="30" placeholder="ex. escalade" aria-label="Autre sport" enterkeyhint="done"><button data-act="mspAddOk">OK</button></div>` : ""}`;
}
const mspOff = () => { const d = mspDraft(); return d.sp.length || d.none ? "" : "disabled"; };
// Coach, la première fois : cette question remplace l'écran
function mspAskHTML() {
  return `<div class="mspq" data-u="muscu"><h1>Coach</h1><div class="card"><h2>Tu fais un autre sport ?</h2><p class="sm mut" style="margin:0">Pour ne pas te charger les jambes la veille d'un match, par exemple.</p></div>
    <div class="card">${mspChips()}</div><button class="mspgo" data-act="mspOk" ${mspOff()}>Voir mes conseils</button><button class="linkbtn mspno" data-act="mspPass">Passer</button></div>`;
}
// Profil : ce que le coach lit, tout se change
function mspCardHTML() {
  const p = profile(), sp = iaSportsDits(), row = (l, v, k) => `<button class="msprow" data-act="mspOpen" data-v="${k}"><span class="mut">${l}</span><b>${esc(v || "À choisir")}<i aria-hidden="true">›</i></b></button>`;
  return `<div class="card mspcard" data-u="muscu"><h2>Mon entraînement</h2><p class="xs mut" style="margin:0 0 4px">Ce que le coach lit avant de répondre. Une ligne vide : il ne suppose rien.</p>
    ${row("Niveau", (iaNiv() || [])[0], "level")}${row("Mes séances", iaTxt(p.trSplit, 60) || (iaProgramme() || {}).name, "split")}${row("Autres sports", sp ? sp.join(", ") || "Aucun" : iaSports().replace(/ ×\d+/g, ""), "sports")}</div>`;
}
function mspSheet(k) {
  const p = profile(), P = iaProgramme(), opt = (l, d, v, on) => `<button class="mspopt ${on ? "on" : ""}" data-act="mspPick" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}"><b>${esc(l)}</b>${d ? `<span class="xs mut">${esc(d)}</span>` : ""}</button>`;
  if (k === "level") return `<div data-u="muscu"><h2 style="margin:0 0 10px">Ton niveau en muscu</h2>${[1, 2, 3].map(n => opt(IA_NIV[n][0], IA_NIV[n][1], n, +p.level === n)).join("")}${opt("Je ne sais pas", "Estimé d'après ton nombre de séances", "", ![1, 2, 3].includes(+p.level))}</div>`;
  if (k === "split") return `<div data-u="muscu"><h2 style="margin:0 0 10px">Mes séances</h2>${opt("Comme mon programme", P ? P.name : "Pas encore de programme choisi", "", !p.trSplit)}${MSP_SPLITS.map(l => opt(l, "", l, p.trSplit === l)).join("")}</div>`;
  return `<div data-u="muscu"><h2 style="margin:0 0 10px">Mes autres sports</h2>${mspChips()}<button class="mspgo" data-act="mspOk" ${mspOff()}>Enregistrer</button></div>`;
}
function mspAdd() {
  const i = $("#mspIn"), v = iaTxt(i ? i.value : "", 30), d = mspDraft(); if (!v) return false;
  const l = [...MSP_SPORTS, ...d.sp].find(x => x.toLowerCase() === v.toLowerCase()) || v.charAt(0).toUpperCase() + v.slice(1);
  if (!d.sp.includes(l) && d.sp.length < 10) d.sp.push(l); d.none = false; d.add = false; return true;
}
Object.assign(ACT, {
  mspTog: el => { const d = mspDraft(), v = el.dataset.v; mspAdd(); d.sp = d.sp.includes(v) ? d.sp.filter(x => x !== v) : d.sp.length < 10 ? [...d.sp, v] : d.sp; d.none = false; mspDraw(); },
  mspNone: () => { const d = mspDraft(); d.none = !d.none; d.sp = []; d.add = false; mspDraw(); },
  mspAdd: () => { const d = mspDraft(); if (d.add) mspAdd(); d.add = !d.add; mspDraw(); const i = $("#mspIn"); if (i) i.focus(); },
  mspAddOk: () => { mspAdd(); mspDraw(); },
  mspOk: () => { mspAdd(); const d = mspDraft(); if (!d.sp.length && !d.none) return; const sh = !!S.sheet; S.msp = null; mspSet({ trSports: d.sp, trAsked: true }); if (sh) closeSheet(); render(); },
  mspPass: () => { S.msp = null; mspSet({ trAsked: true }); render(); },
  mspOpen: el => { const k = el.dataset.v; S.msp = null; openSheet(() => mspSheet(k)); },
  mspPick: el => { const v = el.dataset.v; mspSet(el.dataset.k === "level" ? { level: +v || null } : { trSplit: v }); closeSheet(); render(); }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && e.target.id === "mspIn") { e.preventDefault(); ACT.mspAddOk(); } });
