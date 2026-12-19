// ===================== « MA SALLE » : les salles connues (nuit du 19/12/2026, décision de Vuthy Q59 A · Q60 A) =====================
// « Je veux que cette option soit possible pour tout le monde » : on choisit son enseigne (Basic-Fit, PureGym, Planet Fitness, Smart Fit…)
// ou « Salle indépendante / autre » ; le matériel habituel se coche tout seul dans le lieu « en salle ». Idée d'une appli coréenne (sa vraie
// salle) et des types de salle d'autres applis ; à notre sauce : de vraies enseignes de nombreux pays, chacune avec un TYPE (ce qui marche
// partout, même pour une salle de Chicago ou de Casablanca qui n'est pas dans la liste) plus le matériel que SON SITE OFFICIEL annonce
// (sources privées : .private/analyses/concurrents/comparaisons/salles-connues-sources.md). Jamais de chiffre inventé.
// La règle : l'enseigne ne change que le « coché au départ » du lieu « en salle » (salleDefaut, src/salle.js). Ce que la personne a coché ou
// décoché à la main (document « salle », c.salle, daté) passe toujours avant : il reste quand elle change d'enseigne. Sans enseigne : la
// liste d'avant, exactement (tout coché sauf les 4 lignes rares).
// Gardé dans le document « salle » (hors ligne, synchronisé) : e = { id: <enseigne> | "autre", ty: <type>, t: quand, ok: 1 = carte « Vérifie… » fermée }
// Types : la liste des lignes cochées (ids de tools/salle_lignes.json). « complete » = null = toutes les lignes sauf les rares (comme avant).
// Choix prudent : en cas de doute, une machine peu courante n'est pas cochée (la personne la coche si sa salle l'a).
const SALLE_TYPES = [
  ["complete", "Grande salle complète", "Plusieurs plateaux : poids libres, machines, cardio", null],
  ["quartier", "Salle de quartier ou à bas prix", "Machines guidées, poids libres, cardio",
    "halteres barre disques barre_ez kettlebell banc rack smith banc_lombaires barre_traction barres_dips medecine_ball ballon m_dev_couche m_dev_epaules m_pec_fly m_tirage_vertical m_tirage_horizontal m_presse m_leg_ext m_leg_curl m_adducteurs m_pupitre poulie_double m_assiste tapis velo rameur elliptique"],
  ["force", "Salle de force", "Racks, barres, haltères, peu de machines",
    "halteres barre disques barre_ez kettlebell trap_bar landmine banc rack banc_lombaires barre_traction barres_dips elastiques m_presse m_leg_ext m_leg_curl m_tirage_vertical m_tirage_horizontal poulie_double velo rameur"],
  ["cross", "Box de cross-training", "Barres, kettlebells, anneaux, rameur",
    "halteres barre disques kettlebell rack barre_traction anneaux elastiques medecine_ball box corde_sauter cordes_ondul rameur velo"],
  ["hotel", "Petite salle (hôtel, résidence, travail)", "Haltères, un banc, un peu de cardio",
    "halteres banc tapis velo elliptique"]];
// [id, nom, pays (codes ISO), type, matériel annoncé par le site officiel (en plus du type)] — relevé du 19/12/2026
const SALLE_ENS = [
  ["24-hour-fitness", "24 Hour Fitness", "US", "complete", ""],
  ["activ-fitness", "ACTIV FITNESS", "CH", "quartier", "halteres poulie_double"],
  ["altafit", "Altafit", "ES", "quartier", ""],
  ["anytime-fitness", "Anytime Fitness", "US CA MX GB IE FR ES IT DE NL MA", "quartier", ""],
  ["athletic", "Athletic", "CO", "quartier", ""],
  ["basic-fit", "Basic-Fit", "FR BE LU NL ES DE", "quartier", "banc_lombaires barre box disques elliptique escalier halteres m_dev_couche m_dev_epaules m_leg_ext m_presse m_tirage_vertical poulie_double rack tapis traineau velo"],
  ["bd-gyms", "BD Gyms", "IE", "quartier", ""],
  ["better", "Better", "GB", "quartier", ""],
  ["bio-ritmo", "Bio Ritmo", "BR", "complete", ""],
  ["bluefit", "Bluefit", "BR", "quartier", ""],
  ["bodytech-br", "Bodytech", "BR", "complete", ""],
  ["bodytech-co", "Bodytech", "CO", "complete", ""],
  ["california-gym", "California Gym", "TN DZ", "complete", ""],
  ["calypso-fitness", "Calypso Fitness", "PL", "quartier", ""],
  ["chuze-fitness", "Chuze Fitness", "US", "quartier", "elliptique escalier rameur tapis"],
  ["city-club", "City Club", "MA", "quartier", ""],
  ["cityfit", "CityFit", "PL", "quartier", ""],
  ["clever-fit", "clever fit", "DE AT CH", "quartier", ""],
  ["crunch-fitness", "Crunch Fitness", "US CA", "quartier", ""],
  ["david-lloyd-clubs", "David Lloyd Clubs", "NL BE GB IE", "complete", ""],
  ["dir", "DiR", "ES", "complete", "halteres"],
  ["easyfitness", "EASYFITNESS", "DE", "quartier", "elliptique escalier rameur tapis trx velo"],
  ["elancia", "Elancia", "FR", "quartier", ""],
  ["element-gyms", "Element Gyms", "PT", "quartier", "banc elliptique halteres tapis velo"],
  ["eos-fitness", "EoS Fitness", "US", "quartier", ""],
  ["equinox", "Equinox", "US", "complete", ""],
  ["everlast-gyms", "Everlast Gyms", "GB", "quartier", ""],
  ["fit-express", "Fit Express", "IT ES", "quartier", ""],
  ["fit-one", "FIT/One", "DE", "quartier", ""],
  ["fit4less", "Fit4Less", "CA", "quartier", ""],
  ["fitactive", "FitActive", "IT", "quartier", ""],
  ["fitinn", "FITINN", "AT", "quartier", "banc disques elliptique halteres tapis"],
  ["fitness-first", "Fitness First", "DE GB", "complete", "barre halteres poulie_double rack"],
  ["fitness-park", "Fitness Park", "ES FR MA", "complete", "corde_sauter elliptique escalier rameur tapis velo"],
  ["fitness-up", "Fitness UP", "PT", "quartier", "elliptique rameur tapis velo"],
  ["fitnesspark", "Fitnesspark", "CH", "complete", "ballon elliptique escalier poulie_double rack rameur tapis trx velo"],
  ["fitx", "FitX", "DE", "quartier", "cordes_ondul halteres m_presse tapis"],
  ["flyefit", "Flyefit", "IE", "quartier", ""],
  ["forus", "Forus", "ES PT", "complete", ""],
  ["getfit", "GetFIT", "IT", "complete", ""],
  ["gofit", "GOfit", "ES PT", "complete", ""],
  ["gold-s-gym", "Gold's Gym", "US DE IT", "complete", ""],
  ["goodlife-fitness", "GoodLife Fitness", "CA", "complete", ""],
  ["healthcity", "HealthCity", "NL", "complete", ""],
  ["holmes-place", "Holmes Place", "DE AT PT", "complete", "halteres rameur tapis velo"],
  ["indigo-fitness", "INDIGO Fitness", "CH", "complete", ""],
  ["jd-gyms", "JD Gyms", "GB", "quartier", "banc disques escalier tapis velo"],
  ["jims", "Jims", "BE LU", "quartier", ""],
  ["john-harris-fitness", "John Harris Fitness", "AT", "complete", "barre disques halteres"],
  ["john-reed", "John Reed", "DE AT", "complete", ""],
  ["keepcool", "Keepcool", "FR", "quartier", ""],
  ["kineo", "Kineo", "BE", "complete", ""],
  ["l-appart-fitness", "L'Appart Fitness", "FR", "quartier", "barre_traction cordes_ondul halteres kettlebell"],
  ["l-orange-bleue", "L'Orange Bleue", "FR", "quartier", "tapis velo"],
  ["la-fitness", "LA Fitness", "US CA", "complete", ""],
  ["lemonfit", "Lemonfit", "PT", "complete", ""],
  ["let-s-go-fitness", "Let's Go Fitness", "CH", "quartier", "elliptique escalier rameur tapis"],
  ["liberty-gym", "Liberty GYM", "FR", "quartier", "barre elliptique escalier halteres rameur tapis velo"],
  ["life-time", "Life Time", "US", "complete", "ballon banc barre box disques elastiques elliptique escalier halteres kettlebell medecine_ball poulie_double rack rameur sac_frappe tapis traineau trx velo"],
  ["magic-form", "Magic Form", "FR", "quartier", ""],
  ["mcfit", "McFIT", "DE AT PL IT", "quartier", "barre disques elliptique escalier halteres rameur tapis velo"],
  ["metropolitan", "Metropolitan", "ES", "complete", ""],
  ["neoness", "Neoness", "FR", "quartier", ""],
  ["nuffield-health", "Nuffield Health", "GB", "complete", ""],
  ["on-air", "ON AIR", "FR MA", "complete", ""],
  ["orange-palestre-italiane", "Orange Palestre Italiane", "IT", "complete", ""],
  ["panobianco", "Panobianco", "BR MX", "quartier", ""],
  ["planet-fitness", "Planet Fitness", "US CA ES", "quartier", "smith"],
  ["puregym", "PureGym", "GB US", "quartier", "banc elliptique escalier kettlebell m_adducteurs m_dev_couche m_dev_epaules m_presse m_pupitre m_tirage_vertical medecine_ball rack rameur tapis velo"],
  ["selfit", "Selfit", "BR", "quartier", ""],
  ["skyfit-academia", "Skyfit Academia", "BR", "quartier", ""],
  ["smart-fit", "Smart Fit", "BR MX CO MA AR CL PE EC GT CR PA DO SV HN PY UY VE", "quartier", "barre disques elliptique halteres rameur tapis"],
  ["snap-fitness", "Snap Fitness", "US CA IE ES", "quartier", ""],
  ["solinca", "Solinca", "PT", "complete", ""],
  ["spinning-center-gym", "Spinning Center Gym", "CO", "quartier", ""],
  ["sport-city", "Sport City", "MX", "complete", ""],
  ["sportcity", "SportCity", "NL", "quartier", "elliptique halteres rameur tapis velo"],
  ["sportoase", "Sportoase", "BE", "complete", ""],
  ["sports-world", "Sports World", "MX", "complete", ""],
  ["stark-smart-gym", "Stark Smart Gym", "CO", "quartier", ""],
  ["supera", "Supera", "ES PT", "complete", ""],
  ["superfit", "SUPERFIT", "DE", "quartier", ""],
  ["synergym", "Synergym", "ES", "quartier", "elliptique escalier tapis velo"],
  ["the-gym-group", "The Gym Group", "GB", "quartier", ""],
  ["trainmore", "TrainMore", "NL", "quartier", ""],
  ["ufc-gym", "UFC Gym", "MA", "complete", ""],
  ["unique-fitness-clubs", "Unique Fitness Clubs", "MA", "complete", ""],
  ["update-fitness", "update Fitness", "CH", "quartier", ""],
  ["vasa-fitness", "VASA Fitness", "US", "quartier", "barre disques poulie_double rack"],
  ["virgin-active", "Virgin Active", "IT GB", "complete", ""],
  ["vita-liberte", "Vita Liberté", "FR", "quartier", ""],
  ["vivagym", "VivaGym", "ES PT", "quartier", "banc barre elliptique escalier halteres poulie_double rameur tapis velo"],
  ["we-on", "We/On", "ES", "complete", ""],
  ["wellness-sport-club", "Wellness Sport Club", "FR", "complete", "escalier m_dev_couche m_hack rameur tapis"],
  ["west-wood-club", "West Wood Club", "IE", "complete", "elliptique escalier rack rameur tapis velo"],
  ["ymca", "YMCA", "US CA", "complete", ""],
  ["zdrofit", "Zdrofit", "PL", "quartier", ""],
  ["econofitness", "Éconofitness", "CA", "quartier", ""],
  ["energie-cardio", "Énergie Cardio", "CA", "quartier", ""]
];
const SALLE_PAYS = {"FR": "France", "ES": "Espagne", "DE": "Allemagne", "PT": "Portugal", "MA": "Maroc", "US": "États-Unis", "GB": "Royaume-Uni", "IT": "Italie", "BE": "Belgique", "CH": "Suisse", "LU": "Luxembourg", "NL": "Pays-Bas", "AT": "Autriche", "PL": "Pologne", "IE": "Irlande", "CA": "Canada", "MX": "Mexique", "BR": "Brésil", "CO": "Colombie", "DZ": "Algérie", "TN": "Tunisie", "AR": "Argentine", "CL": "Chili", "PE": "Pérou", "EC": "Équateur", "GT": "Guatemala", "CR": "Costa Rica", "PA": "Panama", "DO": "République dominicaine", "SV": "Salvador", "HN": "Honduras", "PY": "Paraguay", "UY": "Uruguay", "VE": "Venezuela"};
const salleType = ty => SALLE_TYPES.find(t => t[0] === ty) || null;
const salleEnsById = id => { const r = SALLE_ENS.find(e => e[0] === id); return r ? { id: r[0], nom: r[1], pays: r[2].split(" "), ty: r[3], lignes: r[4] ? r[4].split(" ") : [] } : null; };
// l'enseigne choisie : { id, nom, ty, autre, lignes } ou null (aucune). Une enseigne retirée de la liste plus tard garde le type noté au choix.
function salleEns() {
  const e = salleDoc().e; if (!e || !e.id) return null;
  if (e.id === "autre") return salleType(e.ty) ? { id: "autre", nom: salleType(e.ty)[1], ty: e.ty, autre: true, lignes: [] } : null;
  const x = salleEnsById(e.id); if (x) return x;
  return salleType(e.ty) ? { id: e.id, nom: salleType(e.ty)[1], ty: e.ty, autre: true, lignes: [] } : null;
}
// les lignes cochées au départ « en salle » avec cette enseigne (type + matériel annoncé), ou null sans enseigne ; gardé tant que e ne change pas
let _salleEnsMemo = { k: "", s: null };
function salleEnsSet() {
  const e = salleDoc().e, k = e ? `${e.id}|${e.ty}` : ""; if (k === _salleEnsMemo.k) return _salleEnsMemo.s;
  const x = salleEns(); let s = null;
  if (x) { const t = salleType(x.ty); s = new Set(t[3] ? t[3].split(" ") : SALLE.lignes.filter(l => !l.rare).map(l => l.id)); x.lignes.forEach(l => { if (SALLE.by[l]) s.add(l); }); }
  _salleEnsMemo = { k, s }; return s;
}
// choisir son enseigne (id d'une enseigne de la liste) ou « autre » avec un type. Les cases changées à la main (c) ne bougent pas.
function salleEnsChoisir(id, ty) {
  const x = id === "autre" ? null : salleEnsById(id); if (id !== "autre" && !x) return false; const t = x ? x.ty : ty; if (!salleType(t)) return false;
  const D = clone(salleDoc()) || {}; D.e = { id, ty: t, t: Date.now() }; Store.set("salle", D); return true;
}
function salleEnsOk() { const D = clone(salleDoc()) || {}; if (!D.e || D.e.ok) return false; D.e = Object.assign({}, D.e, { ok: 1 }); Store.set("salle", D); return true; }
// le pays de la personne : réglage du profil, sinon la région du téléphone (« fr-FR » → FR) ; seulement la langue (« es ») → son pays principal
function sallePays() {
  if (typeof pnRegion === "function") { const r = pnRegion(); const nav = String((typeof navigator !== "undefined" && navigator.language) || "");
    if (r && (/[-_][A-Za-z]{2}\b/.test(nav) || (Store.get("profile", {}) || {}).country)) return r; }
  const m = String((typeof navigator !== "undefined" && navigator.language) || "fr").match(/^([a-z]{2})(?:[-_]([A-Za-z]{2}))?/i);
  if (m && m[2]) return m[2].toUpperCase();
  return ({ fr: "FR", es: "ES", de: "DE", pt: "PT", it: "IT", nl: "NL", pl: "PL", en: "US" })[(m ? m[1] : "fr").toLowerCase()] || "FR";
}
const salleEnsCle = s => (typeof salleNomCle === "function" ? salleNomCle(s) : String(s || "").toLowerCase());
// la liste à montrer : { ici: [enseignes du pays de la personne], autres: [les autres] } (ordre alphabétique) ; avec une recherche,
// seulement celles dont le nom (ou le nom d'un de leurs pays) commence par les mots tapés (« basic » → Basic-Fit, « espagne » → les salles d'Espagne)
function salleEnsListe(q, pays) {
  const P = pays || sallePays(), w = salleEnsCle(q).split(" ").filter(Boolean), tout = SALLE_ENS.map(r => salleEnsById(r[0]));
  const ok = x => { if (!w.length) return true; const nom = salleEnsCle(x.nom), mots = (nom + " " + x.pays.map(p => salleEnsCle(SALLE_PAYS[p] || "")).join(" ")).split(" "), colle = nom.replace(/ /g, "");
    return w.every(m => mots.some(y => y.startsWith(m))) || colle.includes(w.join("")); };
  const L = tout.filter(ok).sort((a, b) => a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" }));
  return { pays: P, ici: L.filter(x => x.pays.includes(P)), autres: L.filter(x => !x.pays.includes(P)) };
}

// ---------- l'écran ----------
// Profil › Ma salle, lieu « en salle » : la ligne « 🏢 Ta salle · Choisir › » (ou l'enseigne choisie et « Changer »), puis la carte « Vérifie… »
function salleEnsLigneHTML() {
  const x = salleEns(), e = salleDoc().e || {};
  const ligne = x ? `<div class="msens" data-u="muscu"><span class="msem" aria-hidden="true">🏢</span><span class="grow"><b>${esc(x.nom)}</b><span class="msx">${x.autre ? "Salle indépendante · matériel habituel coché" : "Matériel habituel coché"}</span></span><button class="linkbtn mslink" data-act="msEnsOpen" aria-label="Changer d'enseigne (${esc(x.nom)})">Changer</button></div>`
    : `<button class="msens" data-u="muscu" data-act="msEnsOpen"><span class="msem" aria-hidden="true">🏢</span><span class="grow"><b>Ta salle</b><span class="msx">Choisis ton enseigne : le matériel se coche tout seul</span></span><span class="mslink">Choisir ›</span></button>`;
  const verif = x && !e.ok ? `<div class="msverif" role="note"><span class="grow"><b>Vérifie dans ta salle</b><span class="msx">Chaque club est un peu différent : décoche ce qui manque, coche ce qui est en plus.</span></span><button class="linkbtn mslink" data-act="msEnsVu" aria-label="OK, j'ai compris : fermer ce conseil">OK</button></div>` : "";
  return ligne + verif;
}
// les pays d'une enseigne, celui de la personne en premier : « FR · US · CA +8 »
const msEnsPaysTxt = (x, P) => { const p = x.pays.includes(P) ? [P].concat(x.pays.filter(c => c !== P)) : x.pays; return p.length > 3 ? p.slice(0, 3).join(" · ") + " +" + (p.length - 3) : p.join(" · "); };
function msEnsListeHTML(q) {
  const cur = salleEns(), L = salleEnsListe(q), P = L.pays, nomP = SALLE_PAYS[P] || P;
  const row = x => { const on = !!cur && !cur.autre && cur.id === x.id;
    return `<button class="msarow msensrow" role="radio" aria-checked="${on}" data-act="msEnsPick" data-v="${esc(x.id)}"><span class="grow"><b>${esc(x.nom)}</b></span><span class="xs mut msenspays">${esc(msEnsPaysTxt(x, P))}</span>${on ? `<span class="mschk" aria-hidden="true">${MS_COCHE}</span>` : ""}</button>`; };
  const autreOn = !!cur && !!cur.autre; // choix « Salle indépendante » visible en rouvrant la liste (relecture du 19/12)
  const autre = `<button class="mscard msensautre" role="radio" aria-checked="${autreOn}" data-act="msEnsAutre"><span class="grow"><b>Salle indépendante / autre</b><span class="msx">Tu choisis seulement le genre de salle</span></span>${autreOn ? `<span class="mschk" aria-hidden="true">${MS_COCHE}</span>` : ""}<span class="mslink" aria-hidden="true">›</span></button>`;
  const bloc = (titre, ls) => ls.length ? `<span class="mslab">${esc(titre)}</span><div class="msenslist" role="group" aria-label="${esc(titre)}">${ls.map(row).join("")}</div>` : "";
  if (!L.ici.length && !L.autres.length) return `<p class="xs mut msensvide">Aucune enseigne trouvée. Choisis « Salle indépendante / autre » : on coche le matériel selon le genre de salle.</p>${autre}`;
  return q ? bloc(nomP, L.ici) + bloc(L.ici.length ? "Autres pays" : "Enseignes", L.autres) + autre
    : bloc(nomP, L.ici) + autre + bloc("Autres pays", L.autres);
}
// l'écran « Ton enseigne » : une page entière (pas une feuille du bas : recherche + liste, clavier ouvert sur iPhone)
function viewMsEns() {
  const st = msSt(), E = st.ens;
  if (E.etape === "type") { const x = salleEns(), cur = x && x.autre ? x.ty : "";
    return `${statusBanner()}<div class="row" style="gap:6px;align-items:center" data-u="muscu"><button class="ghost amback" data-act="msEnsRetour" aria-label="Retour à la liste des enseignes">‹</button><h1 style="margin:0">Ta salle</h1></div>
      <p class="xs mut" style="margin:4px 0 10px">Quel genre de salle ? On coche le matériel le plus courant, tu corriges ensuite.</p>
      <div class="msq" role="radiogroup" aria-label="Genre de salle" data-u="muscu">${SALLE_TYPES.map(([k, n, d]) => `<button class="msqopt${k === cur ? " on" : ""}" role="radio" aria-checked="${k === cur}" data-act="msEnsType" data-v="${k}"><span class="grow"><b>${esc(n)}</b><span class="msx">${esc(d)}</span></span><span class="msradio${k === cur ? " on" : ""}" aria-hidden="true"></span></button>`).join("")}</div>`; }
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center" data-u="muscu"><button class="ghost amback" data-act="msEnsFerme" aria-label="Retour à Ma salle">‹</button><h1 style="margin:0">Ton enseigne</h1></div>
    <p class="xs mut" style="margin:4px 0 10px">Le matériel habituel de ta salle se coche tout seul. Ce que tu as changé à la main reste.</p>
    <input type="search" class="msensq" placeholder="🔍 Chercher une salle" value="${esc(E.q || "")}" data-input="msEnsQ" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Chercher une salle">
    <div id="msEnsList" data-u="muscu" role="radiogroup" aria-label="Enseignes">${msEnsListeHTML(E.q || "")}</div>`;
}
// le haut de Profil › Ma salle passe par ici : l'écran « Ton enseigne » quand il est ouvert, sinon Ma salle avec la ligne de l'enseigne (lieu « en salle »)
(function () { const v0 = viewMaSalle; viewMaSalle = function () { const st = msSt(); if (st.ens) return viewMsEns();
  const h = v0.apply(this, arguments); return st.lieu === "salle" ? h.replace('<div id="msBody">', `<div id="msEns">${salleEnsLigneHTML()}</div><div id="msBody">`) : h; }; })();
// le champ de recherche a encore le clavier : render() attendrait qu'on le quitte (isEditing) ; on le quitte d'abord
const msEnsBlur = () => { const a = document.activeElement; if (a && a.blur && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) a.blur(); };
function msEnsFin() { msEnsBlur(); const st = msSt(); st.ens = null; st.lieu = "salle"; st.rare = false; window.scrollTo(0, 0); render(); }
Object.assign(ACT, {
  msEnsOpen: () => { const st = msSt(); st.ens = { q: "", etape: "liste" }; window.scrollTo(0, 0); render(); },
  msEnsFerme: () => { msEnsBlur(); msSt().ens = null; window.scrollTo(0, 0); render(); },
  msEnsRetour: () => { const st = msSt(); if (st.ens) st.ens.etape = "liste"; window.scrollTo(0, 0); render(); },
  msEnsPick: el => { if (!salleEnsChoisir(el.dataset.v)) return; msEnsFin(); },
  msEnsAutre: () => { msEnsBlur(); const st = msSt(); if (st.ens) st.ens.etape = "type"; window.scrollTo(0, 0); render(); },
  msEnsType: el => { if (!salleEnsChoisir("autre", el.dataset.v)) return; msEnsFin(); },
  msEnsVu: () => { salleEnsOk(); render(); },
});
// la recherche : on ne refait que la liste (le clavier reste ouvert)
document.addEventListener("input", ev => { const el = ev.target; if (!el || !el.dataset || el.dataset.input !== "msEnsQ") return; const st = msSt(); if (!st.ens) return;
  st.ens.q = el.value; const b = document.getElementById("msEnsList"); if (b) b.innerHTML = msEnsListeHTML(el.value); });
