// ===================== RÉGLAGES (lot 3 du 28/12/2026, cahier privé « la séance et les réglages ») =====================
// Une roue en haut du Profil ouvre Réglages. UNE SEULE LISTE, RG_PAGES : chaque page est faite de lignes, et la recherche lit les mêmes
// lignes (« Plus petit disque — Séance › Barres et disques »). Ajouter un réglage = ajouter une ligne ici, il se trouve tout seul.
// Une ligne : { id, ic, l (nom), v (choix actuel, à droite), sub, kw (autres mots pour la recherche), info (le petit i) } et une sorte :
//   to: page       ouvre une page            act / av : une action déjà existante (data-act, data-v)
//   on + set       interrupteur              opts + cur + set : un choix court, ouvert sous la ligne (seg : côte à côte)
//   page           le petit i ouvre une page d'explication (à la place de info)
//   num + set      un chiffre à écrire       sels : plusieurs listes (Barres et disques)
// Tout s'enregistre seul : rgSave(texte, …) écrit et montre « Changé : … · Annuler ». Un interrupteur n'existe que si sa fonction marche.
// Données : le document « profile » (synchronisé), champs ajoutés seulement : restPro, restVals, restAuto, restVib, finReste.
// Test : dev/testpagereglages.py. Couleurs : jetons du thème seulement (reglages.css).
const RG_P = {
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.9l.1-.1A1.7 1.7 0 0 0 3.1 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1A2 2 0 1 1 7 4.2l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1A2 2 0 1 1 19.8 7l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>', halt: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>', fork: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-8M17 13c-2 0-2.5-2-2.5-5s1-5 2.5-5z"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8zM10 20.5h4"/>', sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9.5a4 4 0 0 1 0 5M18.5 7a8 8 0 0 1 0 10"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 10l4 4M20 10l-4 4"/>', vibr: '<rect x="8" y="5" width="8" height="14" rx="2"/><path d="M4.5 9v6M19.5 9v6"/>',
  theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1.5A3.8 3.8 0 0 1 17.5 18.5z"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.1"/>', star: '<path d="M12 3c1 5 4 8 9 9-5 1-8 4-9 9-1-5-4-8-9-9 5-1 8-4 9-9z"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>', list: '<path d="M10 6h11M10 12h11M10 18h11M3 6l1.5 1.5L7 4.5M3 12l1.5 1.5L7 10.5M3.5 17h3v3h-3z"/>', moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>', back: '<path d="M4 5v4.5h4.5M4.3 9.5A8.5 8.5 0 1 1 3.5 13M12 8v4.5l3 1.5"/>',
  disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>', chart: '<path d="M4 4v16h16M8 15l4-4 3 3 5-6"/>', minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', steps: '<path d="M3 20h5v-5h5v-5h5V5h3"/>', calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.1M12 12h.1M15.5 12h.1M8.5 16h.1M12 16h.1M15.5 16h.1"/>', bolt: '<path d="M13 3 5 13.5h6L10 21l9-11h-6z"/>', drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', pct: '<path d="M19 5 5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  cal: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/>', fridge: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M6 9.5h12M9 5.5v2M9 12.5v3"/>', turn: '<path d="M4 5v5h5M4.5 10a8 8 0 1 1-.5 4"/>', scale: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 9.5a5 5 0 0 1 7 0l-2 2.5h-3z"/>', mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>', heart: '<path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 6-8.5 11-8.5 11z"/>',
  down: '<path d="M12 3v12M7 10.5l5 5 5-5M5 20.5h14"/>', up: '<path d="M12 16V4M7 8.5l5-5 5 5M5 20.5h14"/>', table: '<rect x="4" y="4.5" width="16" height="15" rx="2"/><path d="M4 9.5h16M4 14.5h16M10 4.5v15"/>', out: '<path d="M13 4H6v16h7M10 12h11M17.5 8.5 21 12l-3.5 3.5"/>', key: '<circle cx="8" cy="15" r="4.5"/><path d="M11.3 11.7 20 3M16 7l3 3"/>', goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5.5-6.5"/>', cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H4c0 3 1 4.5 3.3 5M17 5.5h3c0 3-1 4.5-3.3 5M12 14v3.5M8.5 20.5h7M10 17.5h4"/>', voice: '<path d="M4 5h16v11h-9l-4 4v-4H4zM8 10.5h8"/>', music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', ruler: '<path d="M12 3v18M8.5 6.5 12 3l3.5 3.5M8.5 17.5 12 21l3.5-3.5"/>'
};
const rgIc = k => `<svg class="rgic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RG_P[k] || ""}</svg>`;
const pfGearHTML = () => `<button class="rggear" data-act="rglOpen" aria-label="Réglages">${rgIc("gear")}</button>`; // lue aussi par l'onglet Profil

// ---------- enregistrer, avec « Annuler » ----------
let rgUndoT = 0;
function rgBar(txt, undo) {
  $$(".rgundo, .pdtoast").forEach(x => x.remove()); clearTimeout(rgUndoT);
  const el = document.createElement("div"); el.className = "rgundo"; el.setAttribute("role", "status"); el.innerHTML = `<span>${esc(`Changé : ${txt}`)}</span><button>Annuler</button>`;
  el.querySelector("button").addEventListener("click", () => { el.remove(); clearTimeout(rgUndoT); undo(); render(); });
  document.body.appendChild(el); rgUndoT = setTimeout(() => el.remove(), 6000);
}
// remet dans un document les champs notés avant (absent avant = retiré), sans toucher au reste (une synchro a pu passer entre-temps)
function rgPut(id, keys, old) { const d = clone(Store.get(id, {}) || {}); keys.forEach(k => { if (old[k] === undefined) delete d[k]; else d[k] = old[k]; }); Store.set(id, d); }
function rgSave(txt, o, after) { // o : champs du profil
  const p = clone(Store.get("profile", {}) || {}), keys = Object.keys(o), old = {}; keys.forEach(k => { old[k] = p[k] ?? (k === "uW" || k === "uB" ? uOf(k) : p[k]); }); // unité devinée du pays : « Annuler » remet celle qu'on voyait
  setProfileKeys(o); if (after) after(); render(); rgBar(txt, () => { rgPut("profile", keys, old); if (after) after(); });
}
const rgDo = (txt, go, undo) => { go(); render(); rgBar(txt, undo); };
const rgLow = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").toLowerCase();
const rgNum = v => String(Math.round(v * 100) / 100).replace(".", ",");
const rgLoc = v => (+v).toLocaleString("fr-FR");
const finResteOn = () => profile().finReste !== false; // « Montrer ce qu'il restait » (finseance.js)

// ---------- les pages ----------
const rgMMSS = s => fmtDur(s * 1000), REST_PICK = [45, 60, 75, 90, 105, 120, 135, 150, 180, 210, 240, 300];
function rgRestRow(id, ic, l, k, kw) { const c = restCfg(); return { id, ic, l, v: rgMMSS(c[k]), kw: "temps pause " + (kw || ""), opts: [...new Set([...REST_PICK, c[k]])].sort((a, b) => a - b).map(s => [s, rgMMSS(s)]), cur: c[k],
  set: v => rgSave(`${l} ${rgMMSS(+v)}`, { restVals: { gros: c.gros, petit: c.petit, monte: c.monte, [k]: +v } }) }; }
function rgBars() { // Barres et disques
  const w = uW(), lb = w === "lb", opt = (kind, L) => { const cur = barKg(kind), vals = cur > 0 && !L.some(x => Math.abs(x - cur) < 0.05) ? [...L, cur].sort((a, b) => a - b) : L;
    return { l: { barre: "Barre droite", ez: "Barre EZ", smith: "Smith" }[kind], id: kind, cur: cur > 0 ? String(vals.find(x => Math.abs(x - cur) < 0.05)) : cur == null ? "" : "0", opts: [...(cur == null ? [["", "À choisir"]] : []), ...vals.map(x => [String(x), uWTxt(x)]), ["0", "Je ne sais pas"], ["x", "Un autre poids…"]], num: { val: uWVal(cur) ?? "", unit: w },
      set: (v, own) => { if (v === "") return; const old = clone((Store.get("profile", {}) || {}).bars), kg = own ? uWRead(v, cur) : +v; if (!(kg >= 0 && kg <= 60)) return toast("Entre 0 et 60 kilos"); rgDo(kg ? uWTxt(kg) : "je ne sais pas", () => setBarKg(kind, kg), () => rgPut("profile", ["bars"], { bars: old })); } }; };
  const K = lb ? [15, 25, 35, 45, 55].map(x => x * U_LB) : [5, 7.5, 10, 12.5, 15, 17.5, 20, 25], kg = L => L.map(x => [String(x), `${fmtKg(x)} kg`]), inc = +profile().increment || 2.5;
  return [opt("barre", K), opt("ez", K), opt("smith", K),
    lb ? { l: "Plus petit disque", id: "plate", fixe: "2,5 lb" } : { l: "Plus petit disque", id: "plate", cur: String(plateMinOf()), opts: kg([0.5, 1, 1.25, 2.5]), set: v => rgSave(`plus petit disque ${fmtKg(+v)} kg`, { plateMin: +v }) },
    lb ? { l: "Cran de charge", id: "inc", fixe: "5 lb" } : { l: "Cran de charge", id: "inc", cur: String(inc), opts: kg([...new Set([0.5, 1, 1.25, 2, 2.5, 5, inc])].sort((a, b) => a - b)), set: v => rgSave(`cran de charge ${fmtKg(+v)} kg`, { increment: +v }) }];
}
const rgSeances = () => { const C = nutCfg(), g = guessWeek(), n = g.filter((x, i) => ((C.plan && C.plan[i]) || x) === "muscu").length; return `${n} séance${n > 1 ? "s" : ""}`; };
const rgConn = () => typeof Sync !== "undefined" && !!Sync.sess() && !!CFG().url;
const rgLangName = () => langInfo(curLang()).name;
const rgKcal = () => { const T = targets(), own = +profile().manualKcal > 0; return own ? rgLoc(T.kcal) : `Auto, ${rgLoc(T.kcal)}`; };
// un chiffre du profil, avec ses bornes : hors bornes, rien n'est gardé et on le dit
const rgNumRow = (o, key, min, max, unit, say) => { const cur = profile()[key]; return Object.assign({ num: { val: cur ?? "", unit, min, max }, set: v => rgSave(say(v), { [key]: v }) }, o); };

const RG_PAGES = {
  main: { t: "Réglages", s: () => [
    { h: "Ce que je fais", r: [{ id: "seance", ic: "halt", l: "Séance", to: "seance" }, { id: "nutrition", ic: "fork", l: "Nutrition", to: "nutrition" }] },
    { h: "L'appli", r: [{ id: "notifs", ic: "bell", l: "Notifications", v: (c => c.off ? "Coupées" : c.prof === "perso" ? "Personnalisé" : NOTIF_INFO[c.prof][1])(notifCfg()), to: "notifs" },
      { id: "sons", ic: "sound", l: "Sons et vibrations", v: sndCfg().off ? "Coupés" : "", to: "sons" },
      { id: "apparence", ic: "theme", l: "Apparence", v: (RG_THEME.find(x => x[0] === themePref()) || RG_THEME[0])[1], to: "apparence" },
      { id: "langue", ic: "globe", l: "Langue et unités", v: `${rgLangName()}, ${uW()}`, to: "langue" }] },
    { h: "Moi", r: [{ id: "compte", ic: "cloud", l: "Compte et données", to: "compte" }] },
    { h: "Besoin d'aide", r: [{ id: "aide", ic: "help", l: "Aide", to: "aide" }, { id: "news", ic: "star", l: "Nouveautés", to: "news" }] }] },

  seance: { t: "Séance", up: "main", s: () => { const p = profile(), ac = autoCloseH(), bn = banned().size, hL = [[0, "Jamais"], [3, "3 h"], [5, "5 h"], [8, "8 h"]]; return [
    { h: "Pendant la séance", r: [{ id: "repos", ic: "timer", l: "Repos", v: restCfg().nom, to: "repos", kw: "pause minuteur" },
      { id: "awake", ic: "phone", l: "Garder l'écran allumé", info: "Pendant ta séance, le téléphone ne se verrouille pas tout seul. Tu vois ton repos sans le toucher. Après la séance, tout redevient normal.", on: p.keepAwake !== false, set: v => rgSave(v ? "écran allumé" : "l'écran s'éteint tout seul", { keepAwake: v }, () => typeof wakeSync === "function" && wakeSync()) }] },
    { h: "À la fin", r: [{ id: "reste", ic: "list", l: "Montrer ce qu'il restait", info: "Sous le bilan : les séries pas cochées et ce que tu as changé aujourd'hui, pour les garder si tu veux. Coupé : rien n'est demandé, et ton programme ne change pas.", on: finResteOn(), set: v => rgSave(v ? "montrer ce qu'il restait" : "ne plus montrer ce qu'il restait", { finReste: v }) },
      { id: "oubli", ic: "moon", l: "Fermer si j'oublie", info: "Une séance oubliée se ferme toute seule après ce temps sans série. Tes séries sont gardées, et tu peux la rouvrir au retour.", v: (hL.find(x => x[0] === ac) || [0, `${ac} h`])[1], opts: hL, cur: ac, seg: true, kw: "fermeture auto séance oubliée", set: v => rgSave(+v ? `fermer après ${v} h` : "ne jamais fermer", { autoClose: +v }) }] },
    { h: "Charges et stats", r: [{ id: "comparer", ic: "back", l: "Comparer avec", v: lastScope() === "routine" ? "La même séance" : "La dernière fois", info: "La colonne « Dernière fois » montre ta dernière fois sur l'exercice, dans n'importe quelle séance, ou seulement dans la même séance du programme.", opts: [["any", "La dernière fois"], ["routine", "La même séance"]], cur: lastScope(), seg: true, kw: "dernière fois routine", set: v => rgSave(v === "routine" ? "la même séance" : "la dernière fois", { lastScope: v }) },
      { id: "barres", ic: "disc", l: "Barres et disques", v: barKg("barre") ? uWTxt(barKg("barre")) : "", sels: rgBars(), kw: "poids des barres" },
      { id: "wustats", ic: "chart", l: "Compter l'échauffement", info: "Allumé : les séries d'échauffement comptent aussi dans le volume et les records.", on: !!p.wuStats, kw: "stats volume records", set: v => rgSave(v ? "l'échauffement compte" : "l'échauffement ne compte pas", { wuStats: v }) },
      { id: "ecartes", ic: "minus", l: "Exercices écartés", v: bn ? String(bn) : "Aucun", to: "ecartes", kw: "masqués ne plus me le proposer" }] }]; } },
  ecartes: { t: "Exercices écartés", up: "seance", s: () => [], html: () => { const L = [...banned()]; return L.length ? `<div class="rgcard">${L.map(id => `<div class="rglrow st"><span class="rgl"><b>${esc(getEx(id).name)}</b></span><button class="rgbtn" data-act="rgUnban" data-v="${esc(id)}">Remettre</button></div>`).join("")}</div>${rgFoot("Ils ne te sont plus proposés, et sont remplacés dans tes programmes.")}` : rgFoot("Aucun exercice écarté. Pendant une séance, « Ne plus me le proposer » les range ici."); } },
  repos: { t: "Repos", up: "seance", s: () => [
    { r: [{ id: "reposprof", l: "Durée du repos", v: restCfg().nom, nu: true, opts: REST_PROF.map(x => [x[0], x[1]]), cur: restCfg().prof, seg: true, kw: "court normal long", set: v => rgSave(`repos ${REST_PROF.find(x => x[0] === v)[1].toLowerCase()}`, { restPro: v, restVals: null }) }] },
    { r: [rgRestRow("gros", "halt", "Gros exercices", "gros", "squat développé"), rgRestRow("petit", "minus", "Petits exercices", "petit", "isolation"), rgRestRow("monte", "steps", "Montée en charge", "monte", "échauffement")] },
    { r: [{ id: "reposauto", ic: "timer", l: "Il part quand je coche", on: profile().restAuto !== false, kw: "repos automatique", set: v => rgSave(v ? "le repos part quand tu coches" : "le repos ne part plus tout seul", { restAuto: v }) }, { id: "sons", ic: "sound", l: "Sons et vibrations", to: "sons", dup: true }], f: "Un exercice peut garder son propre repos." }] },

  nutrition: { t: "Nutrition", up: "main", s: () => { const p = profile(), C = nutCfg(), T = targets(), own = +p.manualKcal > 0, n = fgCfg().notif; return [
    { h: "Mes calories", r: [{ id: "kcal", ic: "calc", l: "Calories", v: rgKcal(), kw: "kcal manuelles objectif", seg: true, opts: [["auto", "Auto"], ["moi", "Je choisis"]], cur: own ? "moi" : "auto", num: own ? { val: p.manualKcal, unit: "kcal", min: 800, max: 8000 } : null,
        set: (v, num) => num ? rgSave(`${rgLoc(v)} kcal`, { manualKcal: v }) : v === "auto" ? rgSave("calories en automatique", { manualKcal: null }) : own ? null : rgSave("tu choisis tes calories", { manualKcal: Math.round(T.kcal / 10) * 10 }) },
      rgNumRow({ id: "prot", ic: "bolt", l: "Protéines", v: `${rgNum(p.protPerKg)} g par kilo`, kw: "g/kg" }, "protPerKg", 0.8, 4, "g par kilo", v => `protéines ${rgNum(v)} g par kilo`),
      rgNumRow({ id: "lip", ic: "drop", l: "Lipides", v: `${rgNum(p.fatPerKg)} g par kilo`, kw: "gras g/kg" }, "fatPerKg", 0.4, 3, "g par kilo", v => `lipides ${rgNum(v)} g par kilo`)] },
    { h: "Les jours de sport", r: [{ id: "cycle", ic: "steps", l: "Manger plus les jours de sport", info: "Plus de glucides les jours d'entraînement, un peu moins les autres. Tes protéines ne changent pas, et sur la semaine tu restes à ton objectif.", on: C.on, kw: "objectifs selon le jour cycle", set: v => rgSave(v ? "manger plus les jours de sport" : "pareil tous les jours", { cycleOn: v }) },
      C.on && { id: "ecart", ic: "pct", l: "Écart", v: `${C.pct} %`, seg: true, opts: [5, 10, 15, 20].map(x => [x, `${x} %`]), cur: C.pct, set: v => rgSave(`écart ${v} %`, { cyclePct: +v }) },
      { id: "semaine", ic: "cal", l: "Ma semaine type", v: rgSeances(), to: "semaine", kw: "jours lundi repos" }] },
    { h: "Cuisine", r: [{ id: "frigo", ic: "fridge", l: "Frigo", v: n ? `Rappel à ${n}` : "Rappels éteints", act: "fgRegl", kw: "à finir" },
      typeof AL_PAYS !== "undefined" && { id: "pays", ic: "globe", l: "Pays des aliments", v: (AL_PAYS.find(x => x[0] === alCountry()) || ["", ""])[1], opts: AL_PAYS, cur: alCountry(), set: v => { const old = clone(Store.get("profile", {}) || {}); rgDo(AL_PAYS.find(x => x[0] === v)[1], () => alSet(v), () => rgPut("profile", Object.keys(Object.assign({}, old, Store.get("profile", {}))).filter(k => JSON.stringify(old[k]) !== JSON.stringify((Store.get("profile", {}) || {})[k])), old)); } }] }]; } },
  semaine: { t: "Ma semaine type", up: "nutrition", s: () => { const C = nutCfg(), g = guessWeek(); return [{ r: [{ id: "jours", nu: true, l: "Ma semaine type", dup: true, sels: DAYS_FR.map((l, i) => ({ l, id: "wk" + i, cur: (C.plan && C.plan[i]) || "", opts: [["", `Auto (${DAY_TYPES[g[i]][1].toLowerCase()})`], ...Object.entries(DAY_TYPES).map(([v, x]) => [v, x[1]])],
    set: v => { const a = C.plan ? C.plan.slice() : ["", "", "", "", "", "", ""]; a[i] = v; rgSave(`${l.toLowerCase()}, ${v ? DAY_TYPES[v][1].toLowerCase() : "auto"}`, { weekPlan: a.some(Boolean) ? a : null }); } })) }], f: "« Auto » devine avec tes 4 dernières semaines." }]; } },

  notifs: { t: "Notifications", up: "main", s: () => [{ r: [{ id: "nrest", l: "Fin du repos", hid: true }, { id: "nrap", l: "Rappel de séance", hid: true }, { id: "nrel", l: "Relance après 1 semaine sans séance", hid: true }] }], html: () => notifsHTML() },
  sons: { t: "Sons et vibrations", up: "main", s: () => [{ r: [{ id: "samb", l: "Silencieux, simple ou guidé", hid: true }, { id: "sson", l: "Sonnerie", hid: true }, { id: "svol", l: "Volume du son", hid: true }, { id: "smom", l: "Décompte 5, 4, 3, 2, 1", hid: true, mo: true }, { id: "svoix", l: "Voix", hid: true, mo: true, kw: "coach parle" }, { id: "scoch", l: "Son quand je coche une série", hid: true, mo: true }, { id: "srec", l: "Son du record", hid: true, mo: true }, { id: "sbtn", l: "Vibration des boutons", hid: true }] }], html: () => sonsHTML() },
  apparence: { t: "Apparence", up: "main", s: () => { const inv = localStorage.getItem("muscu_inv3d") === "1", th = v => () => { try { localStorage.setItem("muscu_theme", v); } catch (e) {} applyTheme(); Object.values(V3.scenes).forEach(s => s.renderer.dispose()); V3.scenes = {}; }, iv = v => () => { try { localStorage.setItem("muscu_inv3d", v ? "1" : "0"); } catch (e) {} }; return [
    { r: [{ id: "theme", ic: "theme", l: "Thème", v: (RG_THEME.find(x => x[0] === themePref()) || RG_THEME[0])[1], kw: "clair sombre nuit couleur", seg: true, opts: RG_THEME, cur: themePref(), set: v => rgDo(`thème ${RG_THEME.find(x => x[0] === v)[1].toLowerCase()}`, th(v), th(themePref())) },
      typeof rangsHidden === "function" && { id: "rangs", ic: "cup", l: "Rangs", on: !rangsHidden(), set: v => rgSave(v ? "rangs affichés" : "rangs cachés", { hideRanks: !v }) }] },
    { h: "Corps en 3D", r: [{ id: "inv3d", ic: "turn", l: "Inverser la rotation", info: "Change le sens quand tu tournes le corps avec deux doigts.", on: inv, set: v => rgDo(v ? "rotation inversée" : "rotation normale", iv(v), iv(inv)) }] }]; } },
  langue: { t: "Langue et unités", up: "main", s: () => { const u = [["kg", "kg"], ["lb", "lb"]]; return [
    { r: [{ id: "lang", ic: "globe", l: "Langue", v: langLabel(curLang()), act: "langOpen", kw: "language idioma sprache lingua english" }] },
    { r: [{ id: "uw", ic: "disc", l: "Charges", v: uW(), seg: true, opts: u, cur: uW(), kw: "livres kilos unités", set: v => rgSave(`charges en ${v}`, { uW: v, uTrip: {} }) },
      { id: "ub", ic: "scale", l: "Poids du corps", v: uB(), seg: true, opts: u, cur: uB(), kw: "livres kilos unités", set: v => rgSave(`poids du corps en ${v}`, { uB: v }) }], f: "Tout reste enregistré en kg : changer d'unité ne modifie aucune séance ni aucune pesée." }]; } },

  compte: { t: "Compte et données", up: "main", s: () => { const on = rgConn(), wait = on ? Object.keys(Store.meta.dirty).length : 0; return [
    { h: "Mon compte", r: [on && { id: "mail", ic: "mail", l: "E-mail", v: (Sync.sess().user || {}).email || "", st: true },
      on && { id: "sync", ic: "cloud", l: "Synchronisation", v: wait ? `${wait} à envoyer` : Store.lastSync ? "À jour" : "En attente", act: "syncNow" },
      typeof ACCORD !== "undefined" && on && { id: "accord", ic: "star", l: "Analyse des repas et conseils", v: ACCORD.on() ? "Activée" : "Coupée", act: ACCORD.on() ? "acOff" : "acAsk", kw: "coach accord" },
      { id: "sante", ic: "heart", l: "Santé", soon: true, kw: "apple santé health connect pas", info: "Tes pas et ton activité arriveront tout seuls : Apple Santé sur iPhone, Health Connect sur Android. En attendant, note tes pas dans « Suivi du jour »." }] },
    { h: "Mes données", r: [{ id: "save", ic: "down", l: "Sauvegarder", act: "donSave", kw: "sauvegarde exporter" }, { id: "restore", ic: "up", l: "Restaurer", act: "donRestore", kw: "sauvegarde importer" }, { id: "csv", ic: "table", l: "Tableau pour Excel", act: "donCsv", kw: "csv exporter" },
      { id: "histo", ic: "back", l: "Récupérer mon historique", act: "recupGo", av: "profile", kw: "importer autre appli" },
      typeof SP !== "undefined" && SP.clientId() && { id: "spotify", ic: "music", l: "Spotify", v: SP.tok() ? "Connecté" : "", act: SP.tok() ? "spLogout" : "spLogin", kw: "musique" },
      typeof aiKeysHTML === "function" && { id: "cles", ic: "key", l: "Clés des photos et de l'analyse", to: "cles" }], f: `« Sauvegarder » crée un fichier de tout ton compte, à remettre avec « Restaurer ». Il contient tes données de santé : garde-le pour toi. Les photos et les mots de tes séances n’y sont pas : ils restent sur cet appareil. <button class="linkbtn" data-act="exportData">Copier en texte</button><br>${rgDataLine()}` },
    on && { r: [{ id: "out", ic: "out", l: "Se déconnecter", act: "logout" }, { id: "outall", ic: "out", l: "Se déconnecter de tous mes appareils", act: "logoutAll" }] }]; },
    html: s => `${rgConn() || typeof syncCardHTML !== "function" ? "" : syncCardHTML()}${typeof ACC !== "undefined" ? ACC.cardHTML() : ""}${s}${rgImportHTML()}${rgConn() ? `<button class="rgdel" data-act="mcDel">Supprimer mon compte</button>` : ""}` },
  cles: { t: "Photos et analyse", up: "compte", s: () => [], html: () => (typeof aiKeysHTML === "function" ? aiKeysHTML() : "") },
  aide: { t: "Aide", up: "main", s: () => [{ r: [{ id: "faq", ic: "help", l: "Questions fréquentes", to: "faq" }, !inExpo() && { id: "install", ic: "down", l: "Installer sur l'iPhone", kw: "écran d'accueil", av: "install", act: "rgInfo", info: "Dans Safari : ouvre cette page, touche le bouton Partager, puis « Sur l'écran d'accueil ». L'app s'ouvre ensuite comme une vraie app." }], f: `Version ${typeof BUILD_VERSION !== "undefined" ? BUILD_VERSION : "locale"}` }] },
  faq: { t: "Questions fréquentes", up: "aide", s: () => [{ r: RG_FAQ.map(([q, a], i) => ({ id: "q" + i, l: q, txt: a })) }] },
  news: { t: "Nouveautés", up: "main", s: () => [], html: () => RG_NEWS.map(([d, L]) => `<h2 class="rgh">${d}</h2><div class="rgcard rgtxt">${L.map(x => `<p>${x}</p>`).join("")}</div>`).join("") },

  objectif: { t: "Objectif", up: "profile", s: () => [{ r: [{ id: "mescal", ic: "calc", l: "Mes calories", v: rgLoc(targets().kcal), to: "nutrition", open: "kcal", dup: true }] }],
    html: s => `<div role="radiogroup" aria-label="Objectif">${RG_GOALS.map(([k, t, d]) => rgCard("rgGoal", k, profile().goal === k, "", t, d)).join("")}</div>${s}` },
  infos: { t: "Mes infos", up: "profile", s: () => { const p = profile(), A = [["1.4", "Peu actif (assis)"], ["1.55", "Modéré"], ["1.7", "Actif"], ["1.85", "Très actif"]], sx = [["m", "Homme"], ["f", "Femme"], ["", "Non précisé"]], w = +p.weight || 0; return [
    { r: [rgNumRow({ id: "age", ic: "cal", l: "Âge", v: p.age ? `${p.age} ans` : "À remplir" }, "age", 10, 110, "ans", v => `${v} ans`), rgNumRow({ id: "taille", ic: "ruler", l: "Taille", v: p.height ? `${rgNum(p.height)} cm` : "À remplir" }, "height", 100, 250, "cm", v => `${rgNum(v)} cm`),
      { id: "sexe", ic: "user", l: "Sexe", v: (sx.find(x => x[0] === (p.sex || "")) || sx[2])[1], info: "Sert à calculer tes besoins (calories et repères).", opts: sx, cur: p.sex || "", seg: true, set: v => rgSave((sx.find(x => x[0] === v)[1]).toLowerCase(), { sex: v }) }] },
    { r: [{ id: "poids", ic: "scale", l: "Poids de départ", v: w ? uBk(w) : "À remplir", info: "Sert tant que tu n'as pas de pesée. Ensuite, l'app utilise ta dernière pesée.", num: { val: uBVal(p.weight) ?? "", unit: uB(), min: uB() === "lb" ? 60 : 30, max: uB() === "lb" ? 660 : 300 }, set: v => { const kg = uBRead(v, p.weight); rgSave(`poids de départ ${uBk(kg)}`, { weight: kg }); } },
      { id: "activite", ic: "chart", l: "Activité hors muscu", v: (A.find(x => +x[0] === +p.activity) || ["", String(p.activity || "")])[1], opts: A, cur: String(+p.activity), set: v => rgSave(A.find(x => x[0] === v)[1].toLowerCase(), { activity: +v }) }] }]; } },
  entrainement: { t: "Mon entraînement", up: "profile", s: () => { const p = profile(), sp = iaSportsDits(), tc = v => v || "À choisir"; return [{ r: [{ id: "level", ic: "chart", l: "Niveau", v: tc((iaNiv() || [])[0]), act: "mspOpen", av: "level" }, { id: "split", ic: "cal", l: "Mes séances", v: tc(iaTxt(p.trSplit, 60) || (iaProgramme() || {}).name), act: "mspOpen", av: "split" },
    { id: "sports", ic: "halt", l: "Autres sports", v: tc(sp ? sp.join(", ") || "Aucun" : iaSports().replace(/ ×\d+/g, "")), act: "mspOpen", av: "sports", kw: "foot course" }], f: "Le coach lit ces lignes avant de te répondre. Une ligne vide : il ne suppose rien." }]; } }
};
const RG_THEME = [["clair", "Clair"], ["sombre", "Sombre"], ["auto", "Auto"]];
const RG_GOALS = [["maintien", "Maintien", "tu manges ce que tu dépenses"], ["recomp", "Recomposition", "un peu moins, 5 % : plus sec, plus de muscle"], ["masse", "Prise de masse", "un peu plus, 8 %"], ["seche", "Sèche", "moins, 20 %"]];
const RG_FAQ = [
  ["Est-ce que ça marche sans internet ?", "Oui. Tu notes ta séance et tes repas sans réseau. Avec un compte, tout part en ligne dès que le réseau revient."],
  ["J'ai oublié de terminer ma séance", "Tes séries sont gardées. Au retour, l'app propose de terminer à l'heure de ta dernière série. Sinon elle se ferme toute seule après le temps choisi dans Séance › Fermer si j'oublie."],
  ["D'où viennent mes calories ?", "De ton âge, ta taille, ton poids, ton activité et ton objectif. Après quelques semaines de repas et de pesées notés, l'app se cale sur ce que tu dépenses vraiment."],
  ["Comment garder mes données ?", "Compte et données › Sauvegarder crée un fichier avec tout. Restaurer le relit. Rien n'est écrasé sans te le demander."],
  ["Je change de téléphone", "Connecte-toi avec le même compte sur le nouveau : tout revient. Sans compte, utilise Sauvegarder puis Restaurer."],
  ["Le son ne sonne pas à la fin du repos", "Regarde Sons et vibrations, puis Notifications : il faut que « Fin du repos » soit allumé et que le téléphone autorise les notifications de l'app."]];
const RG_NEWS = [
  ["Décembre", ["<b>Réglages</b> : tout au même endroit, avec une recherche. Chaque changement peut s'annuler.", "<b>Repos</b> : Court, Normal ou Long.", "<b>Fin de séance</b> : la séance est enregistrée dès que tu touches Terminer, et tu as 10 secondes pour annuler.", "<b>Séance</b> : nouveau look, clair et sombre, et supersets tour par tour.", "<b>Langues</b> : français, anglais, espagnol, allemand, italien et portugais (Brésil).", "<b>Allergies</b> : plus d'alertes sur les plats et les produits scannés."]]];

// ---------- dessiner ----------
const rgFoot = t => `<p class="rgfoot">${t}</p>`;
const rgCard = (act, v, on, ic, t, d) => `<button class="rgchoice${on ? " on" : ""}" role="radio" aria-checked="${on}" data-act="${act}" data-v="${v}">${ic ? rgIc(ic) : ""}<span class="rgl"><b>${t}</b><small>${d}</small></span><i aria-hidden="true"></i></button>`;
const rgTog = (on, attr, lab) => `<button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" aria-label="${esc(lab)}" ${attr}><i></i></button>`;
const rgSecs = page => RG_PAGES[page].s().filter(Boolean).map(s => Object.assign({}, s, { r: s.r.filter(Boolean) }));
const rgFind = id => { for (const s of rgSecs(S.rgP)) for (const r of s.r) { if (r.id === id) return r; const x = (r.sels || []).find(y => y.id === id); if (x) return x; } return null; };
function rgDataLine() { return `${Store.ids("d-").length} jours · ${Store.ids("w-").length} séances · ${Object.keys(myFoods()).length} aliments perso`; }
function rgImportHTML() { const h = typeof recupProfilHTML === "function" ? recupProfilHTML() : "", i = h.indexOf("</button>"), r = i < 0 ? "" : h.slice(i + 9).trim(); return r ? `<div class="rgfoot">${r}</div>` : ""; }
function rgNumHTML(id, n) { return `<label class="rgnum"><input data-num="${id}" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${esc(String(n.val ?? "").replace(".", ","))}" aria-label="${esc(rgFind(id)?.l || "")}"><span>${n.unit}</span></label>`; }
function rgSelHTML(x) {
  if (x.fixe) return `<div class="rgsr"><b>${x.l}</b><span>${x.fixe}</span></div>`;
  return `<div class="rgsr"><b>${x.l}</b>${S.rgOwn === x.id ? rgNumHTML(x.id, x.num) : `<select data-sel="${x.id}" aria-label="${esc(x.l)}">${x.opts.map(([v, l]) => `<option value="${esc(v)}" ${v === x.cur ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`}</div>`;
}
function rgOptsHTML(r) {
  const b = ([v, l]) => `<button role="radio" aria-checked="${String(v) === String(r.cur)}" class="${String(v) === String(r.cur) ? "on" : ""}" data-act="rglPick" data-id="${r.id}" data-v="${esc(v)}">${esc(l)}</button>`;
  return `<div class="${r.seg ? "segtabs rgseg" : "rgchips"}" role="radiogroup" aria-label="${esc(r.l)}">${r.opts.map(b).join("")}</div>`;
}
function rgRowHTML(r) {
  if (r.hid) return ""; if (r.nu) return r.sels ? `<div class="rglsub nu">${r.sels.map(rgSelHTML).join("")}</div>` : `<div class="rgnu">${rgOptsHTML(r)}</div>`;
  const can = r.opts || r.num || r.sels || r.txt, op = can && S.rgO === r.id, sw = r.set && "on" in r, i = r.page ? `<button class="rgi" data-act="rgTo" data-v="${r.page}" aria-label="${esc(`${r.l}, explication`)}">i</button>` : r.info && r.act !== "rgInfo" ? `<button class="rgi" data-act="rgInfo" data-v="${r.id}" aria-label="${esc(`${r.l}, explication`)}">i</button>` : "";
  const at = r.st || r.soon || sw ? "" : `data-act="${r.to ? "rgTo" : r.act || "rgFold"}" data-v="${esc(r.av ?? r.to ?? r.id)}"${r.open ? ` data-o="${r.open}"` : ""} role="button" tabindex="0"${can ? ` aria-expanded="${!!op}"` : ""}`;
  const right = sw ? rgTog(r.on, `data-act="rgSw" data-v="${r.id}"`, r.l) : r.soon ? `<span class="rglsoon">bientôt</span>` : `<span class="rgv">${esc(r.v || "")}</span>${r.st ? "" : `<span class="rgch${op ? " op" : ""}" aria-hidden="true">›</span>`}`;
  return `<div class="rglrow${r.st || r.soon || sw ? " st" : ""}" data-id="${r.id}" ${at}>${r.ic ? rgIc(r.ic) : ""}<span class="rgl"><b>${esc(r.l)}</b></span>${i}${right}</div>${op ? `<div class="rglsub">${r.txt ? `<p>${esc(r.txt)}</p>` : ""}${r.sels ? r.sels.map(rgSelHTML).join("") : ""}${r.opts ? rgOptsHTML(r) : ""}${r.num ? rgNumHTML(r.id, r.num) : ""}</div>` : ""}`;
}
const rgSecHTML = s => { const h = s.r.map(rgRowHTML).join(""); return h ? `${s.h ? `<h2 class="rgh">${s.h}</h2>` : ""}<div class="${s.r[0].nu && s.r[0].seg ? "" : "rgcard"}">${h}</div>${s.f ? rgFoot(s.f) : ""}` : ""; };
function viewReglages() {
  const k = RG_PAGES[S.rgP] ? S.rgP : (S.rgP = "main"), P = RG_PAGES[k], secs = rgSecs(k).map(rgSecHTML).join("");
  return `${statusBanner()}<div class="rgpage"><div class="rghd"><button class="ghost amback" data-act="rglBack" aria-label="Retour">‹</button><h1>${P.t}</h1></div>
    ${k === "main" ? `<label class="rgq">${rgIc("search")}<input id="rgQ" type="search" autocomplete="off" placeholder="Rechercher un réglage" aria-label="Rechercher un réglage" value="${esc(S.rgQ || "")}"></label>` : ""}
    <div id="rgList">${k === "main" && (S.rgQ || "").trim() ? rgFoundHTML(S.rgQ) : P.html ? P.html(secs) : secs}</div></div>`;
}
// ---------- la recherche : les mêmes lignes, avec leur chemin ----------
function rgIndex() {
  const out = [], T = k => RG_PAGES[k].t, path = k => (k === "main" || k === "profile" ? [] : [...path(RG_PAGES[k].up), T(k)]);
  Object.keys(RG_PAGES).forEach(k => { rgSecs(k).forEach(s => s.r.forEach(r => { if (r.dup) return; const w = path(k);
    out.push({ p: k === "main" ? r.to : k, o: k === "main" ? "" : r.id, l: r.l, v: r.v || "", ic: r.ic || "sound", w: w.join(" › "), kw: `${r.kw || ""} ${(r.opts || []).map(x => x[1]).join(" ")}`, mo: r.mo });
    (r.sels || []).forEach(x => out.push({ p: k, o: r.id, l: x.l, v: x.fixe || (x.opts.find(y => y[0] === x.cur) || ["", ""])[1], ic: r.ic, w: [...w, r.l].join(" › "), kw: "" })); })); });
  return out;
}
function rgFoundHTML(q) {
  const ws = rgLow(q).split(/\s+/).filter(Boolean), tt = s => (typeof t === "function" ? t(s) : s), sc = x => { const l = rgLow(x.l) + " " + rgLow(tt(x.l)), all = `${l} ${rgLow(x.kw)} ${rgLow(x.w)} ${rgLow(x.w.split(" › ").map(tt).join(" "))}`; return ws.every(w => l.includes(w)) ? 2 : ws.every(w => all.includes(w)) ? 1 : 0; };
  const L = rgIndex().map(x => [sc(x), x]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 20).map(x => x[1]);
  if (!L.length) return rgFoot("Aucun réglage trouvé. Essaie un autre mot.");
  return `<h2 class="rgh">${L.length} résultat${L.length > 1 ? "s" : ""}</h2><div class="rgcard">${L.map(x => `<div class="rglrow" role="button" tabindex="0" data-act="rgTo" data-v="${x.p}" data-o="${x.o}"${x.mo ? ' data-mo="1"' : ""}>${rgIc(x.ic)}<span class="rgl"><b>${esc(x.l)}</b>${x.w ? `<small>${x.w.split(" › ").map(y => `<span>${esc(y)}</span>`).join(" › ")}</small>` : ""}</span><span class="rgv">${esc(x.v)}</span><span class="rgch" aria-hidden="true">›</span></div>`).join("")}</div>`;
}

// ---------- Sons et vibrations ----------
const SND_AMB = { silencieux: { alert: "vibr", setSnd: false, recSnd: false, count: false, voice: false }, simple: { alert: "son", setSnd: false, recSnd: true, count: false, voice: false }, guide: { alert: "son", setSnd: false, recSnd: true, count: true, voice: true } };
const SND_KEY = { alert: "restAlert", count: "restCount" };
function sndAmb(c = sndCfg()) { return Object.keys(SND_AMB).find(k => Object.entries(SND_AMB[k]).every(([x, v]) => c[x] === v) && c.restVib && c.setVib && c.recVib) || ""; }
function sonsHTML() {
  const c = sndCfg(), a = sndAmb(c), op = !!S.rgMo, rd = (k, on, ic, lab) => `<button class="rgrd${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${lab}" data-act="rgSnd" data-k="${k}">${rgIc(ic === "sound" && !on ? "mute" : ic)}</button>`;
  const mom = (ic, t, d, s, v, more = "") => `<div class="rgmom"><div class="rglrow st">${rgIc(ic)}<span class="rgl"><b>${t}</b><small>${d}</small></span>${rd(s[0], s[1], "sound", `${t}, son`)}${rd(v[0], v[1], "vibr", `${t}, vibration`)}</div>${more}</div>`;
  const plus = (k, on, l) => `<button class="rgplus${on ? " on" : ""}" role="switch" aria-checked="${on}" data-act="rgSnd" data-k="${k}">${l}</button>`;
  return `${c.off ? `<div class="sndoff" role="status"><span class="sm">Tous les sons et vibrations sont coupés.</span><button class="small" data-act="sndAllOn">Remettre</button></div>` : ""}<div class="${c.off ? "snddim" : ""}" ${c.off ? "inert" : ""}>
    <div role="radiogroup" aria-label="Ambiance">${[["silencieux", "vibr", "Silencieux", "seulement des vibrations"], ["simple", "bell", "Simple", "une sonnerie à la fin du repos, et pour un record"], ["guide", "voice", "Guidé", "en plus : le décompte 5, 4, 3, 2, 1 et la voix"]].map(([k, ic, t, d]) => rgCard("rgAmb", k, a === k, ic, t, d)).join("")}</div>
    ${a ? "" : rgFoot("Réglé à ta façon. Choisis une ambiance pour revenir à ses réglages.")}
    <div class="rgcard rgpad"><div class="rgsl">Sonnerie</div><div class="rgchips sc" role="radiogroup" aria-label="Sonnerie">${SND_SOUNDS.map(([v, l]) => `<button role="radio" aria-checked="${v === c.sound}" class="${v === c.sound ? "on" : ""}" data-act="rgSon" data-v="${v}">${l}</button>`).join("")}</div>
      <div class="rgsl">Volume du son</div><input id="rgVol" type="range" min="0" max="2" step="1" value="${SND_VOLS.findIndex(v => v[0] === c.vol)}" aria-label="Volume du son" aria-valuetext="${SND_VOLS.find(v => v[0] === c.vol)[1]}"></div>
    <button class="ntfold" data-act="rgMoment" aria-expanded="${op}"><b>Régler chaque moment</b><span class="rgch${op ? " op" : ""}" aria-hidden="true">›</span></button>
    ${op ? `<div class="rgcard">${mom("timer", "Fin du repos", "quand le repos est fini", ["alert", c.alert === "son"], ["restVib", c.restVib], `<div class="rgsl in">En plus</div><div class="rgpl">${plus("count", c.count, "5, 4, 3, 2, 1")}${plus("voice", c.voice, "Voix")}</div>`)}
      ${mom("check", "Série cochée", "quand tu coches", ["setSnd", c.setSnd], ["setVib", c.setVib])}${mom("cup", "Record battu", "quand tu fais mieux", ["recSnd", c.recSnd], ["recVib", c.recVib])}</div>` : ""}
    ${rgFoot(inExpo() ? "Le son passe par-dessus ta musique sans la couper : elle baisse 2 s, puis revient." : "Sur le web, le son et la voix passent par-dessus ta musique (le navigateur ne peut pas la baisser). Les vibrations ne marchent que sur Android.")}
    <div class="rgcard"><div class="rglrow st" data-id="sbtn">${rgIc("vibr")}<span class="rgl"><b>Vibration des boutons</b></span>${rgTog(c.btnVib, 'data-act="rgSnd" data-k="btnVib"', "Vibration des boutons")}</div></div></div>
    ${c.off ? "" : `<button class="ghost sndcut" data-act="sndAllOff">Couper tous les sons et vibrations</button>`}`;
}

// ---------- aller et revenir ----------
function rgGo(page, open) { const q = document.activeElement; if (q && q.id === "rgQ") q.blur(); // sinon l'écran attend la fin de la saisie
  if (S.tab !== "rappel") (S.rgB = S.rgB || []).push({ tab: S.tab, p: S.tab === "reglages" ? S.rgP : "", o: S.rgO, y: window.scrollY }); S.tab = "reglages"; S.rgP = page; S.rgO = open || ""; S.rgOwn = ""; S.sheet = null; render(); window.scrollTo(0, 0); }
Object.assign(ACT, {
  rglOpen: () => { S.rgB = []; S.rgQ = ""; rgGo("main"); },
  rgTo: el => { if (el.dataset.mo) S.rgMo = true; const o = el.dataset.o || ""; rgGo(el.dataset.v, o); const r = o && document.querySelector(`.rglrow[data-id="${o}"]`); if (r) { r.classList.add("found"); r.scrollIntoView({ block: "center" }); } },
  rglBack: () => { const b = (S.rgB || []).pop(), up = (RG_PAGES[S.rgP] || {}).up; S.rgOwn = "";
    if (b && b.tab !== "reglages") { S.tab = b.tab; } else if (b) { S.rgP = b.p; S.rgO = b.o; } else if (up && up !== "profile") { S.rgP = up; S.rgO = ""; } else S.tab = "profile";
    render(); window.scrollTo(0, b ? b.y || 0 : 0); },
  rgFold: el => { S.rgO = S.rgO === el.dataset.v ? "" : el.dataset.v; S.rgOwn = ""; render(); },
  rgInfo: el => { const r = rgFind(el.dataset.v); if (r) openSheet(() => `<h2 style="margin:4px 0 8px">${esc(r.l)}</h2><p class="rgexp">${esc(r.info)}</p><button style="width:100%;margin-top:8px" data-act="closeSheet">Compris</button>`); },
  rgSw: el => { const r = rgFind(el.dataset.v); if (r) r.set(!r.on); },
  rglPick: el => { const r = rgFind(el.dataset.id), v = el.dataset.v; if (!r) return; if (!("num" in r) && !r.nu) S.rgO = ""; if (String(r.cur) === v) return render(); r.set(v); },
  rgGoal: el => { const v = el.dataset.v; if (v !== profile().goal) rgSave(RG_GOALS.find(x => x[0] === v)[1].toLowerCase(), { goal: v }); },
  rgUnban: el => { const id = el.dataset.v, old = clone(Store.get("program", {}).banned || []); rgDo(`${getEx(id).name}, de nouveau proposé`, () => unbanEx(id), () => { const d = clone(Store.get("program", {})); d.banned = [...new Set([...(d.banned || []), ...old.filter(x => x === id)])]; Store.set("program", d); }); },
  rgAmb: el => { const o = {}, A = SND_AMB[el.dataset.v]; Object.keys(A).forEach(k => { o[SND_KEY[k] || k] = A[k]; }); Object.assign(o, { restVib: true, setVib: true, recVib: true }); if (A.voice) o.voiceAsked = true;
    rgSave({ silencieux: "silencieux", simple: "simple", guide: "guidé" }[el.dataset.v], o); if (A.voice) ACT.sndTest({ dataset: { v: "voice" } }); else if (A.alert === "son") ACT.sndTest({ dataset: { v: "sound" } }); },
  rgSon: el => { rgSave(SND_SOUNDS.find(x => x[0] === el.dataset.v)[1].toLowerCase(), { restSound: el.dataset.v }); ACT.sndTest({ dataset: { v: "sound" } }); },
  rgMoment: () => { S.rgMo = !S.rgMo; render(); },
  rgSnd: el => { const k = el.dataset.k, c = sndCfg(), on = k === "alert" ? c.alert !== "son" : !c[k], o = { [SND_KEY[k] || k]: k === "alert" ? (on ? "son" : "vibr") : on }; if (k === "voice") o.voiceAsked = true;
    const n = { alert: "son de fin du repos", restVib: "vibration de fin du repos", count: "décompte", voice: "voix", setSnd: "son quand tu coches", setVib: "vibration quand tu coches", recSnd: "son du record", recVib: "vibration du record", btnVib: "vibration des boutons" }[k];
    rgSave(on ? `${n}, oui` : `${n}, non`, o); if (on && (k === "voice" || k === "count")) ACT.sndTest({ dataset: { v: k } }); }
});
// les listes, les chiffres écrits, le volume ; la recherche ne redessine que la liste (le clavier reste)
function rgNumOk(el) { const id = el.dataset.num, r = rgFind(id); if (!r || !el.isConnected) return; const s = el.value.trim().replace(/\s/g, "").replace(",", "."), v = parseFloat(s), n = r.num || {};
  const old = parseFloat(String(n.val).replace(",", ".")); S.rgOwn = ""; if (v === old) return render();
  if (!(v >= (n.min ?? 0) && v <= (n.max ?? 1e6))) { toast(s === "" ? "Rien n'a changé" : n.max ? `Entre ${rgNum(n.min)} et ${rgNum(n.max)} ${n.unit}` : "Chiffre impossible"); return render(); }
  r.set(v, true); }
document.addEventListener("change", ev => { const el = ev.target; if (!el || !el.dataset || S.tab !== "reglages") return;
  if (el.dataset.sel) { const x = rgFind(el.dataset.sel), v = el.value; el.blur(); if (!x) return; if (v === "x") { S.rgOwn = x.id; render(); const i = $(`[data-num="${x.id}"]`); if (i) { i.focus(); i.select(); } return; } x.set(v); }
  else if (el.dataset.num) { el.blur(); rgNumOk(el); }
  else if (el.id === "rgVol") { const v = SND_VOLS[+el.value] || SND_VOLS[1]; el.blur(); rgSave(`volume ${v[1].toLowerCase()}`, { restVol: v[0] }); ACT.sndTest({ dataset: { v: "sound" } }); } });
document.addEventListener("input", ev => { if (ev.target && ev.target.id === "rgQ") { S.rgQ = ev.target.value; const L = $("#rgList"); if (L) L.innerHTML = S.rgQ.trim() ? rgFoundHTML(S.rgQ) : rgSecs("main").map(rgSecHTML).join(""); } });
document.addEventListener("keydown", ev => { const el = ev.target; if (!el || S.tab !== "reglages") return;
  if (ev.key === "Enter" && el.dataset && el.dataset.num) { ev.preventDefault(); el.blur(); }
  else if ((ev.key === "Enter" || ev.key === " ") && el.classList && el.classList.contains("rglrow") && el.dataset.act) { ev.preventDefault(); el.click(); } });
// les anciens écrans gardent leur nom (liens de l'app iPhone, rappels) et ouvrent la bonne page
const RG_OLD = { rmuscu: "seance", sons: "sons", notifs: "notifs", unites: "langue" };
function rgOldView(v) { S.tab = "reglages"; S.rgP = RG_OLD[v]; S.rgO = ""; return viewReglages(); }
(function () { const tr0 = tabResolve; tabResolve = function (el) { const v = tr0.apply(this, arguments); if (!RG_OLD[v]) return v;
  const b = S.rgB = S.rgB || []; if (S.tab !== "reglages" && S.tab !== "rappel") b.push({ tab: S.tab, p: "", y: window.scrollY }); S.rgP = RG_OLD[v]; S.rgO = ""; return "reglages"; }; })();
if (typeof NAV_OF === "object") Object.defineProperty(NAV_OF, "reglages", { enumerable: true, configurable: true, get: () => NAV_OF.profile || "home" });
if (typeof DS_UNIV === "object") DS_UNIV.reglages = "commun";

// ---------- le Profil : l'en-tête, puis des lignes courtes (tout le reste est dans Réglages) ----------
function profilLignesHTML() {
  const p = profile(), m = appMode(), n = pains().length, h = lieuHabituel(), sc = salleCompte(h), miss = pnMissing().length, tr = weightTrendAt().trend, lv = (iaNiv() || [])[0];
  const G = [{ r: [{ id: "objectif", ic: "goal", l: "Objectif", v: (RG_GOALS.find(x => x[0] === p.goal) || ["", ""])[1], to: "objectif" }, { id: "monpoids", ic: "scale", l: "Mon poids", v: tr != null ? uBk(tr) : "", act: "quickWeight" }, { id: "infos", ic: "user", l: "Mes infos", v: miss ? "À remplir" : "", to: "infos" },
      { id: "bilan", ic: "table", l: "Bilan de la semaine", act: "blOpen", av: "" }, { id: "checkins", ic: "list", l: "Check-ins", act: "checkinHist" }] },
    m !== "nutri" && { h: "Sport", r: [{ id: "entrainement", ic: "chart", l: "Mon entraînement", v: lv || "À remplir", to: "entrainement" }, { id: "salle", ic: "halt", l: "Ma salle", v: `${lieuNom(h, 2)}, ${sc.n} sur ${sc.tot}`, act: "msOpen" }, { id: "douleurs", ic: "heart", l: "Mes douleurs", v: n ? `${n} en cours` : "Aucune", act: "tab", av: "douleurs" }] },
    m !== "muscu" && { h: "Nutrition", r: [{ id: "profilnut", ic: "fork", l: "Mon profil nutrition", v: miss ? "À compléter" : "", act: "tab", av: "profilnut" }] },
    { h: "Mon appli", r: [{ id: "mode", ic: "list", l: "Je m'en sers pour", v: { nutri: "Nutrition", both: "Les deux", muscu: "Muscu" }[m], seg: true, opts: [["nutri", "Nutrition"], ["both", "Les deux"], ["muscu", "Muscu"]], cur: m, setMode: true }], f: "Ça change ce que tu vois sur l'Accueil et dans le Profil. Tes données sont gardées." }];
  return `<div class="rgpage">${G.filter(Boolean).map(rgSecHTML).join("")}</div>`.replace(/data-act="rglPick" data-id="mode"/g, 'data-act="setAppMode"');
}
