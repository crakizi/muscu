// ===================== RÉCUPÉRER MON HISTORIQUE : ÉCRANS (décision de Vuthy du 23/12/2026, option A + portes de C + reconnaissance de B) =====================
// Profil › Mes données › « Récupérer mon historique ». Un assistant en 3 étapes, un bouton principal par écran :
//  1 « Récupère tes anciennes séances » (version simplifiée, Vuthy, 23/12) : un gros bouton « Choisir mon fichier » pour tous les fichiers ;
//    « Je n'ai pas encore mon fichier » → la feuille des applis (3 étapes chacune) ; « Captures, PDF, notes, carnet » (Pro) → « Bientôt ».
//    L'app devine toujours d'abord (appli connue ou tableau) et va droit à 2 ; « Quelle colonne contient quoi ? » ne s'ouvre tout seul que s'il
//    manque une colonne indispensable ; fichier non accepté → un message qui dit quoi faire.
//  2 « Voici ce qu'on a trouvé » : séances, période, exercices reconnus / à vérifier, unité lue avec un exemple (« C'était en lb ? »),
//    doublons laissés, valeurs bizarres montrées (jamais corrigées en silence). RIEN n'est enregistré avant la fin.
//    « Quelque chose ne va pas ? Corriger » (tout fichier) : colonnes, unité, ordre de la date, déjà remplis avec ce qu'on a deviné ;
//    « Voir le résultat » relit le fichier, « Remettre comme deviné » annule les changements.
//    État : I.R0 (lecture devinée), I.fix (corrections appliquées : { cols, df, unit }), I.dr (corrections en cours sur l'écran), I.R (lecture montrée).
//  3 « Exercices à vérifier » : seulement ceux-là, « nom d'origine → notre exercice », toucher = changer, « Créer le mien ».
//  Résultat : records retrouvés, courbes ; « Annuler cet import » pendant 30 jours (tout le lot d'un coup).
// L'import AJOUTE sans jamais écraser ; chaque séance importée porte imp = id du lot (étiquette « importée » dans l'historique) ;
// tout est en kg pleine précision. Les lots et les choix d'exercices sont gardés dans le document « imports » (synchronisé) :
// { lots: [{ id, at, n, src, ids, cx }], map: { nom normalisé: id }, moi: { … : id choisi par la personne }, nt: { … : id proposé, à vérifier, jamais touché } }.
// Portes d'entrée : carte « Retrouve tes records d'avant » sur l'historique vide (ui.js) ; étape « Tu viens d'une autre appli ? »
// prête pour le questionnaire du début (recupEtapeHTML, il n'existe pas encore).
// Dans l'app iPhone (window.MUSCU_IMPORT, posé par l'app) : « Choisir le fichier » ouvre le sélecteur de l'iPhone (message « pickImport ») ;
// l'app décode le fichier et rappelle recupText (pont importText). Tests : dev/testimport.py.
const RECUP_JOURS = 30;
// la liste montrée à la personne (texte d'interface) : nom de l'appli → mode d'emploi pour sortir le fichier
const RECUP_SRC = [
  { k: "a", t: "Strong", sub: "fichier CSV", how: ["Dans Strong : Profil › ⚙ Réglages › « Export Strong Data » (sur Android : « Export Data »).", "Enregistre le fichier dans Fichiers, ou envoie-le toi par e-mail.", "Reviens ici et choisis ce fichier."] },
  { k: "b", t: "Hevy", sub: "fichier CSV", how: ["Dans Hevy : Profil › ⚙ Réglages › « Export & Import Data » › « Export Workouts ».", "Enregistre le fichier dans Fichiers, ou envoie-le toi par e-mail.", "Reviens ici et choisis ce fichier."] },
  { k: "c", t: "Une autre appli", sub: "Liftosaur, ou le fichier CSV de ton appli", how: ["Liftosaur : Me › Import / Export › exporte l'historique en CSV.", "Une autre appli : cherche « Exporter » dans ses réglages et prends le fichier CSV (tableur).", "Choisis-le ici : on devine les colonnes, tu corriges si besoin."] },
  { k: "t", t: "Un tableau", sub: "Excel, Numbers, Google Sheets", how: ["Une ligne par série (ou par exercice avec un nombre de séries).", "Enregistre-le en CSV : Fichier › Exporter (ou Télécharger) › CSV.", "Choisis-le ici : on devine les colonnes, tu corriges si besoin."] },
  { k: "p", t: "Captures, PDF, notes, carnet", sub: "on lit tes séances pour toi", pro: true },
];
// toujours un document utilisable, même si celui de l'appareil est abîmé (un texte à la place d'une liste, une case vide…) : sinon ajouter ou annuler plantait. Ce qui est illisible est mis de côté, jamais effacé
function recupDoc() {
  const objet = x => !!x && typeof x === "object" && !Array.isArray(x), plein = x => x != null && x !== "" && !(Array.isArray(x) && !x.length), D = Store.get("imports", {}), d = objet(D) ? Object.assign({}, D) : {}, mal = {};
  if (!objet(D) && plein(D)) mal.doc = D;
  ["map", "moi", "nt"].forEach(k => { if (objet(d[k])) return; if (plein(d[k])) mal[k] = d[k]; d[k] = {}; });
  const lots = Array.isArray(d.lots) ? d.lots.filter(objet) : []; if (plein(d.lots) && lots.length !== d.lots.length) mal.lots = d.lots; d.lots = lots;
  if (Object.keys(mal).length) d.illisible = (Array.isArray(d.illisible) ? d.illisible : plein(d.illisible) ? [d.illisible] : []).concat(mal);
  return d;
}
const recupInApp = () => !!(window.MUSCU_IMPORT && window.ReactNativeWebView);
const RECUP_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const recupMois = t => { const d = new Date(t); return `${RECUP_MOIS[d.getMonth()]} ${d.getFullYear()}`; };
const recupDate = t => new Date(t).toLocaleDateString("fr-FR");
const recupPl = (n, a, b) => `${n} ${n > 1 ? b : a}`;
const recupKg = kg => (typeof UNI !== "undefined" && typeof uW === "function" ? UNI.txt(kg, uW()) : `${fmtKg(kg)} kg`);
const recupNum = x => String(Math.round(x * 100) / 100).replace(".", ",");

// ---------- règles qui touchent les données de l'app (exercices, séances déjà là) ----------
// tous les exercices qu'on peut proposer (les nôtres, le catalogue, les perso, les variantes) ; index des noms exacts (FR, EN, synonymes, anciens noms)
function recupItems() {
  if (S.impItems) return S.impItems; const items = typeof exPickItems === "function" ? exPickItems() : Object.values(EX), idx = Object.create(null);
  items.forEach(x => [x.name, ...(x.en || []), ...(x.syn || [])].forEach(n => { const k = IMP.norm(n); if (k && !(k in idx)) idx[k] = x.id; }));
  items.forEach(x => (x.anc || []).forEach(n => { const k = IMP.norm(n); if (k && !(k in idx)) idx[k] = x.id; })); // anciens noms (avant le 31/12), après tous les autres
  const st = exUseStats(); Object.keys(idx).forEach(k => { idx[k] = exJumeauFait(idx[k], st); }); // même exercice sous deux identifiants : celui déjà fait
  return (S.impItems = { items, idx, parMat: Object.create(null), aide: Object.create(null), byId: Object.fromEntries(items.map(x => [x.id, x])) });
}
// un exercice créé par la personne (c_…) ; une de nos variantes déjà utilisée (v_…, f_…) est aussi dans ses exercices, mais garde son nom traduit
const recupSien = id => !!customEx()[id] && !/^[vf]_/.test(id);
const recupExists = id => !!(id && (EX[id] || customEx()[id] || recupItems().byId[id]));
// le matériel écrit dans un nom du fichier : [comment le reconnaître, mots à essayer devant ou derrière le nom]. Le plus précis d'abord.
const RECUP_MAT = {
  smith: [/\b(smith|multipower|multipresse|barres? guidees?|barras? guiadas?)\b/, ["smith machine", "smith"]],
  ez: [/\b(ez|sz|(?:barra|bar|barre|stange) [wz])\b/, ["ez bar", "barre ez"]],
  trap: [/\b(trap bar|hex(agonal)? bar|barra hexagonal|barre hexagonale)\b/, ["trap bar", "hex bar"]],
  landmine: [/\blandmine\b/, ["landmine"]],
  kettlebell: [/\b(kettlebells?|kb|pesas? rusas?)\b/, ["kettlebell"]],
  elastique: [/\b(bands?|banded|elastiques?|elastic[oa]?s?|bandas?|ligas?)\b/, ["band", "elastique"]],
  halteres: [/\b(dumb+el+s?|db|kh|halter(?:es?)?|mancuernas?|kurzhanteln?|manubri[o]?)\b/, ["dumbbell", "halteres", "haltere"]],
  poulie: [/\b(cables?|poulies?|poleas?|kabel|kabelzug|seilzug|cav[oi]|polias?|cabos?)\b/, ["cable", "poulie"]],
  barre: [/\b(barbell|bb|lh|barre|barra|langhantel|bilanciere)\b(?! (fixe|fija|fixa|au front))/, ["barbell", "barre"]],
  machine: [/\b(machine plates?|machine|maquina|maschine|macchina|lever|leverage|plate loaded)\b/, ["machine"]],
  corps: [/\b(bodyweight|body weight|poids d[ue] corps|peso (?:corporal|corporeo|del? cuerpo|do corpo|del corpo|propio|proprio)|prop(?:io|rio) peso|korpergewicht|eigengewicht|corpo libero)\b/, ["bodyweight", "au poids du corps"]],
};
// ce qui reste d'un nom sans aucun mot de matériel
const recupMots = s => Object.values(RECUP_MAT).reduce((q, m) => q.replace(new RegExp(m[0].source, "g"), " "), s).trim();
const recupMat = s => Object.keys(RECUP_MAT).find(k => RECUP_MAT[k][0].test(s)) || null;
// un de nos exercices se fait-il avec ce matériel ? Celui que dit son nom (Smith, barre EZ, kettlebell…) passe avant celui de sa fiche
function recupMemeMat(id, e) {
  const x = recupItems().byId[id] || getEx(id); if (!x) return false;
  const n = IMP.norm(`${x.name} ${exNomCalc(x)}`), p = ["smith", "ez", "trap", "landmine", "kettlebell", "elastique"].filter(k => RECUP_MAT[k][0].test(n));
  return p.length ? p.includes(e) : exEqOf(x) === e || (e === "machine" && exEqOf(x) === "corps" && RECUP_MAT.machine[0].test(n)); // « Tractions assistées (machine) » est rangée au poids du corps
}
// entre parenthèses, les seuls mots qui ne changent pas l'exercice, à part son matériel. Tout autre mot, dans n'importe quelle langue : jamais « certain »
const RECUP_NEUTRE = /\b(machine|heavy|light|lourde?|legere?|pesado|ligero|schwer|leicht|pesante|leggero|flat|plat|olympic|olympique|regular|standard|straight bar|barre droite|warm up|echauffement|with|avec|con|com|mit|a|la|le|au|de|the|et|and)\b/g;
// « un bras » n'est pas un reste : recupMemeCote compare les côtés ensuite. Deux matériels (« Band Machine ») : jamais « certain »
const recupSansReste = (q, e) => !(["ez", "trap", "kettlebell", "elastique", "halteres", "barre", "corps"].includes(e) && RECUP_MAT.machine[0].test(q)) &&
  !(e ? q.replace(new RegExp(RECUP_MAT[e][0].source, "g"), " ") : q).replace(new RegExp(RECUP_COTE.source, "g"), " ").replace(RECUP_NEUTRE, " ").trim();
// assisté ou lesté, dans les langues de l'appli : sans lui, une charge d'aide deviendrait un record
const RECUP_AIDE = [[/\b(assist\w*|asistid\w*|unterstutz\w*)\b/, "assisted"], [/\b(weighted|lest\w*|lastr\w*|con peso|com peso|with weights?|avec poids|gewichtet\w*|mit gewicht|zavorr\w*)\b/, "weighted"]];
// « non assistées », « sans lest », « unweighted » : la version simple
const RECUP_SANS = /\b(?:un(?:assisted|weighted)|(?:non|not|no|pas|sans|sin|ohne|senza|sem|nicht) (?:assist\w*|asistid\w*|unterstutz\w*|weight\w*|lest\w*|lastr\w*|peso|poids|gewicht\w*|zavorr\w*|ayuda|aide))\b/g;
// « sans lest », « sin peso », « unweighted » : au poids du corps, pas à la barre (« sin asistencia », lui, n'en dit rien)
const RECUP_SANS_POIDS = /\b(?:unweighted|(?:non|not|no|pas|sans|sin|ohne|senza|sem|nicht) (?:weight\w*|lest\w*|lastr\w*|peso|poids|gewicht\w*|zavorr\w*))\b/;
// ce qu'un nom dit de l'aide ou du lest : ["assisted"], ["weighted"], les deux, ou rien. « Con peso corporal » parle du corps, pas d'un lest
const recupAides = n => { const q = n.replace(RECUP_SANS, " ").replace(new RegExp(RECUP_MAT.corps[0].source, "g"), " "); return RECUP_AIDE.filter(a => a[0].test(q)).map(a => a[1]); };
const recupAideDe = id => { const I = recupItems(), x = I.byId[id] || getEx(id); return I.aide[id] || (I.aide[id] = x ? recupAides(IMP.norm([x.name, ...(x.en || [])].join(" "))) : []); };
// le fichier et notre exercice parlent-ils de la même aide, du même lest ? « Crunch (Weighted Cable) » : la charge de la poulie est le lest
function recupMemeAide(dit, sans, id, e) {
  const a = recupAideDe(id); if (dit.length > 1 || (dit.length && e === "corps")) return false;
  if (dit[0] === "assisted") return a.includes("assisted");
  if (dit[0] === "weighted") return !a.includes("assisted") && (a.includes("weighted") || ["poulie", "halteres", "barre", "kettlebell", "smith", "ez", "trap", "landmine"].includes(e));
  return !sans || !a.length;
}
const recupOwn = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined); // un exercice peut s'appeler « constructor »
// la case d'un nom dans les choix gardés. Un nom dans un autre alphabet (russe, japonais, émojis…) garde son écriture : sans elle, tous ces noms partageraient la même case
const recupCle = name => (!IMP.norm(name) || /[^\p{Script=Latin}\P{L}]/u.test(name) ? String(name).normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim() : IMP.norm(name));
// un seul côté (un bras, une jambe) dans un nom ; et les mouvements qui se font toujours d'un seul côté, même quand le nom ne le dit pas
const RECUP_COTE = /\b(single|one|1) ?(arm|leg|hand|side)|\bsingle dumbbell|\bunilat|\ba? ?une? (bras|main|jambe)\b|\buna? (brazo|mano|pierna|braccio|gamba|perna)\b|\bum braco\b|\beinarm|\beinbein/;
const RECUP_COTE_DIT = /\b(dumbbell row|rowing haltere|remo con mancuerna|meadows row|pistol|standing leg curl|dumbbell snatch|shotgun row)\b/, RECUP_COTE_SEUL = /\b(fentes?|montees? sur|sur le cote|pistol)\b/;
// le fichier et notre exercice disent-ils le même nombre de bras ou de jambes ? « Triceps Pushdown » ne va pas, sûr, dans un exercice à un bras
function recupMemeCote(n, id) {
  const x = recupItems().byId[id] || getEx(id); if (!x || recupSien(id) || [x.name, ...(x.anc || [])].some(y => IMP.norm(y) === n)) return true;
  const k = IMP.norm(`${x.name} ${exNomCalc(x)}`), a = RECUP_COTE.test(n), b = RECUP_COTE.test(k);
  return a === b || (b ? RECUP_COTE_DIT.test(n) : RECUP_COTE_SEUL.test(k));
}
// nom d'origine → { id, sure } : choix déjà fait par la personne, table des noms courants, nom exact ; sinon une proposition à vérifier
function recupMatch(name) {
  const n = recupCle(name), D = recupDoc(), moi = recupOwn(D.moi, n), mem = typeof moi === "string" ? moi : recupOwn(D.map, n) || (IMP.norm(name) ? null : recupOwn(D.map, "")); // un nom fait d'émojis : avant le 01/01/2027, tous partageaient la case vide
  if (!mem || !recupExists(mem) || customEx()[mem]?.deleted) return recupMatchNeuf(name);
  // moi : choisi ou confirmé par la personne, avant ce que l'appli a noté (deux appareils réunis). « 1 » (premières versions) était écrit même sur une ligne jamais touchée : il ne prouve rien
  if (typeof moi === "string") return { id: mem, sure: true };
  const f = recupMatchNeuf(name);
  // le reste, l'appli l'a peut-être proposé seule : certain si la règle d'aujourd'hui dit pareil ; sinon à vérifier, l'ancien exercice gardé, le nouveau montré s'il est sûr ou si le nom est à double sens (« Fly » gardé sur la natation papillon)
  return f.sure && exJumeaux(f.id).includes(mem) ? { id: mem, sure: true } : { id: mem, sure: false, avant: true, neuf: f.id && (f.sure || f.doute) && !exJumeaux(f.id).includes(mem) ? f.id : null };
}
// sans les choix gardés
// une machine qu'on charge avec des disques : si nous avons cette version, c'est elle (« Chest Press (Plate Loaded) » allait, certain, sur la machine guidée)
const RECUP_DISQUES = /\b(plate loaded|(a|de|con|com|mit) (disques|discos|scheiben)|scheiben|dischi)\b/, RECUP_A_DISQUES = { chest_press: "f_cat_developpe_couche_machine_a_disques", f_Machine_Bench_Press: "f_cat_developpe_couche_machine_a_disques", incline_press_machine: "f_cat_developpe_incline_machine_a_disques", shoulder_press: "f_cat_developpe_epaules_convergent_machine_a_disques", v_row_neutral_close_machine_appui_poitrine: "f_cat_rowing_assis_convergent_machine_a_disques", f_cat_rowing_assis_machine_guidee_poitrine_appuyee: "f_cat_rowing_assis_convergent_machine_a_disques" };
// « Chest Press machine sans disques » : ces mots retirés, c'est la machine guidée. Jamais celle à disques, et toujours à vérifier
const RECUP_SANS_DISQUES = /\b(?:non|not|no|pas|sans|sin|ohne|senza|sem|nicht|kein[e]?|without)[ -]+(?:de )?(?:plate[ -]?loaded|plates?|disques?|discos?|scheiben?|dischi|disco|anilhas?|hantelscheiben)\b/gi;
// la marque d'une machine à disques, pas un mouvement : « Hammer Strength Row » se lit « Row (Plate Loaded) ». Seule, on ne sait pas laquelle
const RECUP_MARQUE = /\bhammer(?:[ -]?strength\b|(?= rows?\b))/gi;
// « Rowing Machine Plate Loaded » : le tirage, jamais le rameur. Un nom avec des disques (ou des séries en kilos et en reps, recupPlan) n'est jamais certain sur un cardio
const RECUP_TIRAGE = "v_row_neutral_close_machine_appui_poitrine";
function recupPasCardio(m, disques) {
  if (!m.id || recupSien(m.id) || mtOf(m.id) !== "dist") return m; const t = disques ? RECUP_A_DISQUES[RECUP_TIRAGE] : RECUP_TIRAGE;
  return m.id === "f_Rowing_Stationary" && recupExists(t) ? { id: t, sure: false, doute: true } : { id: m.id, sure: false, doute: m.doute };
}
// les machines à disques qu'on reconnaît d'office quand « plate loaded » est écrit sans parenthèses ; les autres sont proposées, à vérifier
const RECUP_DISQUES_SURS = ["leg_press", "hack_squat", "calf_seated", ...Object.values(RECUP_A_DISQUES)];
const recupAMoi = name => Object.values(customEx()).find(x => x && !x.deleted && recupSien(x.id) && IMP.norm(name) && IMP.norm(x.name) === IMP.norm(name));
// le matériel en deux lettres (« DB Curl ») : lu comme le mot entier, devant puis entre parenthèses. Certain si l'un des deux l'est. Sinon, la proposition
// d'avant reste (vide si elle était vide) : le bon matériel ne vaut jamais un autre mouvement. Seule exception, la même fiche avec le bon matériel, ou le nom écrit dans notre liste
const RECUP_LETTRES = { db: ["Dumbbell", "halteres"], bb: ["Barbell", "barre"], kb: ["Kettlebell", "kettlebell"], ez: ["EZ Bar", "ez"] };
function recupCourt(t) {
  const L = t.match(/\b(?:DB|BB|KB|EZ)\b(?![ -]?(?:bar|barre|barra|curl bar|stange)\b)/gi); if (!L || L.length > 1) return null;
  const [mot, mat] = RECUP_LETTRES[L[0].toLowerCase()], reste = t.replace(L[0], " ").replace(/\(\s*\)/g, " ").replace(/\bOHP\b/gi, "Overhead Press").replace(/\s+/g, " ").trim();
  if (!recupMots(IMP.norm(reste)) || recupMat(IMP.norm(reste))) return null; // un autre matériel est écrit : rien à deviner
  const deux = [`${mot} ${reste}`, /[()]/.test(reste) ? null : `${reste} (${mot})`].filter(Boolean).map(recupMatchNeuf), bon = m => m.id && recupMemeMat(m.id, mat), sur = deux.find(m => m.sure && bon(m)); if (sur) return sur;
  return { mat, m: deux.find(m => m.liste && bon(m)) || null };
}
// la même fiche, avec un autre matériel : « Curl concentré (poulie) » et « Curl concentré (haltère) »
function recupMemeFiche(id, mat) {
  const nom = x => IMP.norm(x.name.replace(/\([^)]*\)/g, " ")), s = recupItems().byId[id]; if (!s) return null;
  const x = recupItems().items.find(x => nom(x) === nom(s) && recupMemeMat(x.id, mat) && !recupAideDe(x.id).length); return x ? x.id : null;
}
function recupMatchNeuf(name) {
  const t = String(name), a = recupAMoi(t); if (a) return { id: a.id, sure: true }; // un exercice créé par la personne, avant toute lecture du nom
  const c = recupCourt(t); if (c && c.sure) return c; const m0 = recupMatchLong(t); if (!c || m0.sure || !m0.id || recupMemeMat(m0.id, c.mat)) return m0;
  const f = recupMemeFiche(m0.id, c.mat); return c.m || (f ? { id: f, sure: false } : m0);
}
function recupMatchLong(t) {
  const sans = t.replace(RECUP_SANS_DISQUES, " "); if (sans !== t) { const m = recupPasCardio(recupMatchNeuf(sans), false), s = recupMatDit(t) === "machine" && Object.keys(RECUP_A_DISQUES).find(k => RECUP_A_DISQUES[k] === m.id); return { id: s || m.id, sure: false, doute: m.doute }; }
  const reste = t.replace(RECUP_MARQUE, " "); if (reste !== t) {
    const mot = IMP.norm(recupMots(IMP.norm(reste))), e = mot && recupMatchVersion(t); if (e && e.sure) return e; // un de nos noms en entier (« Hammer Strength Bench »)
    const m = mot ? recupMatchNeuf(RECUP_DISQUES.test(IMP.norm(reste)) ? reste : `${reste} (plate loaded)`) : { id: "chest_press" }; return { id: m.id, sure: false, doute: m.doute }; }
  const disques = RECUP_DISQUES.test(IMP.norm(t)), fin = m => (disques ? recupPasCardio(m, true) : m);
  const m = recupMatchVersion(t); if (m.sure || /[()]/.test(t) || !/\bplate[ -]?loaded\b/i.test(t)) return fin(m);
  const p = recupMatchVersion(`${t.replace(/\bplate[ -]?loaded\b/i, " ").trim()} (plate loaded)`); // « Leg Press Plate Loaded » : lu comme « Leg Press (Plate Loaded) »
  return fin(p.id ? Object.assign({}, p, { sure: p.sure && RECUP_DISQUES_SURS.includes(p.id) }) : m);
}
function recupMatchVersion(name) { const m = recupMatchBase(name), d = m.id && RECUP_A_DISQUES[m.id]; return d && RECUP_DISQUES.test(IMP.norm(name)) && recupMatDit(name) === "machine" && recupExists(d) ? Object.assign({}, m, { id: d }) : m; }
function recupMatchBase(name) {
  const m = recupMatchNom(name), n = IMP.norm(name), e = recupMatDit(name);
  if (m.sure) return recupMemeCote(n, m.id) && (!e || e === "corps" || recupMemeMat(m.id, e) || recupItems().idx[n] === m.id || (IMP.mouvId(n, "") || {}).sure) ? m : { id: m.id, sure: false }; // un autre matériel que celui écrit : certain seulement si c'est un de nos noms en entier (« Lat machine », « Muscle-up barre »)
  return !e || e === "corps" || (m.id && recupMemeMat(m.id, e)) || recupAides(n).length ? m : (f => ({ id: f || m.id, sure: false, doute: !!f || m.doute }))(recupFrere(n, m.id, e));
}
// notre exercice sans ses noms traduits : en allemand, « Incline Press (Smith Machine) » trouvait une élévation des épaules (« Schulterheben auf der Schrägbank »)
const RECUP_NU = new WeakMap(), recupNu = x => { if (!x || !(x.tr || (x.alt || []).length)) return x; let y = RECUP_NU.get(x); if (!y) { y = Object.assign({}, x, { tr: "", alt: [] }); RECUP_NU.set(x, y); } return y; };
// le matériel écrit : celui des parenthèses d'abord
const recupMatDit = name => recupMat(IMP.norm((String(name).match(/\([^)]*\)/g) || []).join(" "))) || recupMat(IMP.norm(name));
// « Incline Press (Smith) » : notre proposition est aux haltères, mais le même exercice existe à la Smith machine. Même nom sans les parenthèses, un muscle principal en commun, et pas une machine faite pour un autre muscle (« Shrug (machine à mollets) »)
function recupFrere(n, id, e) {
  const I = recupItems(), base = x => IMP.norm(x.name.replace(/\([^)]*\)/g, " ")), noms = I.parNom || (I.parNom = I.items.reduce((o, x) => { (o[base(x)] = o[base(x)] || []).push(x); return o; }, Object.create(null))), disques = /\b(plate loaded|disques|discos|scheiben)\b/, nu = recupMots(n).replace(/\b(bar|stange)\b/g, " ").replace(/ +/g, " ").trim(), a = nu ? recupMatchNom(nu) : {};
  const dit = y => y && nu.split(" ").every(w => !w || EX_STOP.has(w) || exWordScore(w, exTokens(recupNu(y))) > 0); // trouvé sans certitude : il doit reprendre tous les mots du mouvement
  const bon = a.sure || a.liste; // « Leg curl » : assis ou couché, mais bien un leg curl
  for (const src of bon ? [a.id] : [dit(I.byId[a.id]) ? a.id : null, id]) {
    const s = I.byId[src]; if (!s) continue;
    const l = (noms[base(s)] || []).filter(x => recupMemeMat(x.id, e) && !recupAideDe(x.id).length && (x.prim || []).some(p => (s.prim || []).includes(p)) && !/\((?:[^)]*\b)?mollets\b/i.test(x.name));
    const note = x => (disques.test(n) && disques.test(IMP.norm(x.name)) ? 0 : 1000) + x.name.length;
    if (l.length) return exJumeauFait(l.sort((x, y) => note(x) - note(y))[0].id, typeof exUseStats === "function" ? exUseStats() : {});
  }
  return bon ? a.id : null; // sinon le bon mouvement avec un autre matériel (« Barbell Leg Curl » proposait un curl des bras)
}
// des noms qui veulent souvent dire autre chose que ce que dit notre liste : toujours à vérifier. « Extension nuque » : les triceps, pas le cou ; « Rowing (Machine) », « Remo (Máquina) » : le tirage, pas le rameur ; « Rowing » tout seul : l'un ou l'autre ; « Dos » : la natation ou le groupe de muscles
const RECUP_RAME = /^(rowing|rows?|remo|remada|rudern|rematore)$/;
function recupDoute(b, q0) {
  const id = /^extensions? nuque$/.test(b) ? (RECUP_MAT.elastique[0].test(q0) ? "f_cat_extension_au_dessus_de_la_tete_elastique" : /\b(corde|poulie)\b/.test(q0) ? "tri_oh_cable" : "v_tri_oh_cable_haltere_a_deux_mains")
    : b === "dos" && !q0 ? "f_cat_natation_dos_crawle" : b === "rowing" && !q0 ? "f_Rowing_Stationary" : /^machine rows?$/.test(b) || (q0 && RECUP_RAME.test(b) && recupMat(q0) === "machine") ? "v_row_neutral_close_machine_appui_poitrine" : null;
  return id && recupExists(id) ? id : null;
}
// un nom courant en espagnol, allemand, italien ou portugais, avec son matériel n'importe où dans le nom : « Remo con barra », « Barra fixa » (entier d'abord)
function recupMouv(n) {
  const x = IMP.mouvId(n, ""); if (x) return recupExists(x.id) ? x : null;
  const e = recupMat(n), q = e ? n.replace(new RegExp(RECUP_MAT[e][0].source, "g"), " ") : "", y = e && IMP.mouvId((e === "smith" || e === "ez" ? q.replace(/\b(machine|maquina|maschine|macchina|barre|barra|stange|bar)\b/g, " ") : q).replace(/ +/g, " ").trim(), e); // « máquina Smith », « SZ-Stange »
  return y && recupExists(y.id) ? y : null;
}
function recupMatchNom(name) {
  const n = IMP.norm(name), I = recupItems();
  const exact = k => { const m = recupMouv(k); if (m && m.doute) return null; const t = IMP.tableId(k, true); return t && recupExists(t) ? t : I.idx[k] && !customEx()[I.idx[k]]?.deleted ? I.idx[k] : m && m.sure ? m.id : null; };
  const q0 = IMP.norm((String(name).match(/\([^)]*\)/g) || []).join(" ")), bb = IMP.norm(String(name).replace(/\([^)]*\)/g, " ")), t0 = IMP.tableId(n, true), doute = !(t0 && /nuque/.test(n)) && recupDoute(bb, q0);
  const mv = recupMouv(n), seul = n && !recupMots(n); // « Barra », « Haltères » : un matériel, pas un exercice
  if (doute || seul || (mv && mv.doute)) { const a = Object.values(customEx()).find(x => x && !x.deleted && !/^[vf]_/.test(x.id) && IMP.norm(x.name) === n); // sauf si la personne a créé un exercice de ce nom
    return a ? { id: a.id, sure: true } : seul ? { id: recupMat(n) === "trap" && recupExists("f_Trap_Bar_Deadlift") ? "f_Trap_Bar_Deadlift" : null, sure: false, doute: recupMat(n) === "trap" } : { id: doute || mv.id, sure: false, doute: true, liste: !doute }; } // « Trap bar » tout seul : presque toujours le soulevé de terre
  const x = exact(n); if (x) return { id: x, sure: true };
  const dit = recupAides(n), sans = !dit.length && (n.replace(RECUP_SANS, " ") !== n || RECUP_MAT.corps[0].test(n)), net = k => k.replace(RECUP_SANS, " ").replace(/ +/g, " ").trim();
  const b = net(bb), q = net(q0), e = recupMat(q || (q0 ? "" : n)) || (RECUP_SANS_POIDS.test(q0 || n) ? "corps" : null);
  const st = typeof exUseStats === "function" ? exUseStats() : {}, sug = l => (typeof exSuggest === "function" ? exSuggest(l, sans ? `${b} ${q}` : name, st) : null), deux = l => ((I.tr ??= I.items.some(x => x.tr)) ? [l.nu || (l.nu = l.map(recupNu)), l] : [l]); // les noms français et anglais d'abord, comme dans l'appli en français ; les noms traduits seulement s'ils donnent mieux
  const cle = dit.join("+") || (sans ? "sans" : ""), contre = id => !!cle && recupAideDe(id).some(d => !dit.includes(d)); // assisté pour du lesté, lesté pour « sans lest » : jamais proposé
  let autre = null; // la bonne version, mais avec un autre matériel
  const ok = (id, sure) => ({ id, sure: sure && recupMemeAide(dit, sans, id, e) });
  if (q0) {
    // « Dominadas (Asistidas) », « Dips (Band Assisted) » : la version assistée ou lestée du même mouvement, avec le même matériel s'il est dit
    const aide = RECUP_AIDE.find(a => recupAides(q).includes(a[1])), b0 = aide && exact(b), reste = aide ? q.replace(aide[0], " ") : q;
    if (b0) for (const t of [b, ...(IMP.TABLE[b0] || [])]) for (const w of (e ? RECUP_MAT[e][1].map(m => `${m} ${aide[1]}`) : []).concat(aide[1])) for (const k of [`${w} ${t}`, `${t} ${w}`]) {
      const c = exact(k); if (!c) continue; if (!e || recupMemeMat(c, e)) return ok(c, recupSansReste(reste, e) && !(aide[1] === "weighted" && !e && ["barre", "halteres", "kettlebell"].includes(exEqOf(I.byId[b0] || getEx(b0))))); autre = autre || c; }
    // « Lunge (Barbell) » : le même nom avec son matériel devant ou derrière (« barbell lunge »)
    for (const w of (q ? [q] : []).concat(e ? RECUP_MAT[e][1] : [])) for (const k of [`${w} ${b}`, `${b} ${w}`]) { const c = exact(k); if (c && (!e || recupMemeMat(c, e)) && !contre(c)) return ok(c, w === q || recupSansReste(reste, e)); }
    if (mv && !contre(mv.id)) return { id: mv.id, sure: false, liste: true };
    // sinon le nom sans ses parenthèses : certain seulement si rien entre parenthèses ne dit un autre exercice
    const t = IMP.tableId(b, true), c = exact(b); if (c && (!e || recupMemeMat(c, e)) && (!dit.length || recupMemeAide(dit, sans, c, e))) return ok(c, c === (t || (recupMouv(b) || {}).id) && recupSansReste(reste, e));
  }
  if (mv && !contre(mv.id)) return { id: mv.id, sure: false, liste: true }; // proposé par la liste des noms courants
  // à vérifier : d'abord parmi ceux du même matériel (et de la même aide, du même lest), si la proposition reprend presque tous les mots du mouvement ; sinon le même mouvement avec un autre matériel
  const ws = (q0 ? b : e ? n.replace(RECUP_MAT[e][0], " ") : n).split(" ").filter(w => w && !EX_STOP.has(w) && !(dit.length && RECUP_AIDE.some(a => a[0].test(w)))), proche = y => !!y && ws.filter(w => exWordScore(w, exTokens(y)) > 0).length >= Math.ceil(ws.length * 0.75);
  const liste = (k, f) => I.parMat[k] || (I.parMat[k] = I.items.filter(f)), aideOk = y => dit.length ? dit.some(d => recupAideDe(y.id).includes(d)) : !recupAideDe(y.id).length, essais = [];
  if (e && cle) essais.push(() => liste(`${e} ${cle}`, y => recupMemeMat(y.id, e) && aideOk(y)));
  if (e) essais.push(() => liste(cle ? `${e} ~${cle}` : e, y => recupMemeMat(y.id, e) && !contre(y.id)));
  if (cle) essais.push(() => liste(` ${cle}`, aideOk));
  for (const l of essais) for (const k of deux(l())) { const s = sug(k); if (proche(s)) return { id: s.id, sure: false }; }
  const mb = q0 ? recupMouv(b) : null, der = autre || (q0 && exact(b)) || (mb && mb.id); if (der) return { id: der, sure: false };
  // en dernier : la recherche. Il faut plus de la moitié des mots du mouvement, ou la moitié tout juste en mots entiers (« Levantamento terra » donnait VTT, pour « terrain ») ; sinon rien, la personne choisit
  let mieux = null, pts = 0;
  for (const l of deux(I.items)) { const s = sug(l); if (!s) continue; const toks = exTokens(s), N = ws.map(w => Math.max(exWordScore(w, toks), (EX_SYN[w] || []).some(ph => ph.split(" ").every(p => toks.some(t => t.startsWith(p)))) ? 2 : 0)), tot = N.reduce((a, x) => a + x, 0);
    if (tot > pts && (N.filter(x => x > 0).length * 2 > ws.length || (ws.length > 0 && N.filter(x => x >= 2).length * 2 >= ws.length))) { mieux = s.id; pts = tot; } }
  return { id: mieux, sure: false };
}
// un nom écrit par la personne (fichier, exercice à elle) dans une phrase traduite : chaque mot est entouré d'un signe invisible, aucun dictionnaire ne le reconnaît (« Dos » reste « Dos »)
// un mot écrit par la personne (nom de son fichier, mot cherché) : entouré d'un signe invisible, il n'est jamais traduit
const recupTel = s => String(s).replace(/\S+/g, w => `\u200c${w}\u200c`);
const recupExName = id => { const n = (recupItems().byId[id] || getEx(id)).name; return recupSien(id) ? recupTel(n) : n; };
// des séries en kilos et en reps (au moins la moitié) ne vont jamais d'office sur un cardio : « Rowing Machine », 63 kg × 8, est un tirage. Sauf si la personne l'a déjà choisi
function recupSelonSeries(n, m, seances) {
  if (!m.sure || recupSien(m.id) || mtOf(m.id) !== "dist" || typeof recupOwn(recupDoc().moi, recupCle(n)) === "string") return m;
  const L = seances.flatMap(w => w.ex.filter(e => e.name === n).flatMap(e => e.sets)), k = L.filter(s => s.w > 0 && s.r > 0 && !(s.km > 0) && !(s.sec > 0)).length; // une distance ou un temps : un vrai rameur, où les kilos sont le niveau
  return k && k * 2 >= L.length ? recupPasCardio(m, false) : m;
}
// les séances du fichier, avec l'unité choisie ; doublons et valeurs bizarres
function recupPlan() {
  const I = S.imp, ws = IMP.group(I.R.sets, { unit: I.fix && I.fix.unit }), starts = workouts().filter(w => !w.live && w.start).flatMap(w => (w.start0 ? [w.start, w.start0] : [w.start])); // start0 : date d'origine d'une séance importée dont on a changé la date (modifseance.js)
  const dup = new Set(IMP.dups(ws, starts)), add = ws.filter(w => !dup.has(w)), weird = IMP.weird(add);
  const names = []; add.forEach(w => w.ex.forEach(e => { if (!names.includes(e.name)) names.push(e.name); }));
  I.map = I.map || Object.create(null); I.auto = I.auto || Object.create(null); I.base = I.base || Object.create(null);
  names.forEach(n => { if (!I.map[n] || I.map[n] === I.auto[n]) I.map[n] = I.auto[n] = recupSelonSeries(n, I.base[n] || (I.base[n] = recupMatch(n)), add); }); // relu à chaque fois (colonne des kilos corrigée), sauf une ligne touchée par la personne. // auto : ce que l'appli a proposé, pour savoir à l'ajout ce que la personne a changé
  return (I.plan = { ws, add, dup: [...dup], weird, names });
}

// ---------- écrans ----------
function recupHead(step, back) {
  const bars = [1, 2, 3].map(k => `<i class="${k <= step ? "on" : ""}"></i>`).join("");
  return `${statusBanner()}<div class="row imphd" style="gap:6px;align-items:center"><button class="ghost amback" data-act="${back}" aria-label="Retour">‹</button><h1 style="margin:0">Récupérer</h1></div>
    <div class="impbars" role="img" aria-label="Étape ${Math.min(step, 3)} sur 3">${bars}</div>`;
}
// un vrai bouton partout (clavier compris) : sélecteur de l'iPhone dans l'app, sinon il ouvre le champ de fichier caché juste à côté ;
// tous les fichiers se laissent choisir (sinon un tableau Excel serait grisé sans explication) : recupErrTxt dit quoi faire
const recupFileBtn = (label, cls) => `<button class="${cls || ""}" style="width:100%" data-act="recupPick">${label}</button>${recupInApp() ? "" : `<input type="file" data-recup="file" aria-label="${label}" hidden>`}`;
// pendant la lecture : un gros fichier peut bloquer l'écran de longues secondes, on le dit avant
const recupLitHTML = () => `<div class="implit" role="status"><h2 class="imph">Lecture du fichier…</h2><p class="xs mut impsub">Si tu as beaucoup de séances, ça peut prendre un moment.</p></div>`;
function viewRecup() {
  const I = S.imp || (S.imp = { step: 1 });
  const body = I.step === "lit" ? recupLitHTML() : I.step === "bientot" ? recupBientotHTML() : I.step === "cols" ? recupColsHTML() : I.step === 2 ? recupStep2HTML() : I.step === 3 ? recupStep3HTML() : I.step === 4 ? recupDoneHTML() : recupStep1HTML();
  return `<div class="imp" data-u="muscu">${body}</div>`;
}
// étape 1 simplifiée (Vuthy, 23/12) : UN gros bouton pour tous les fichiers (appli connue → aperçu, autre tableau → « Quelle colonne contient
// quoi ? ») ; « Je n'ai pas encore mon fichier » ouvre la feuille des applis (3 étapes chacune) ; captures, PDF, notes, carnet : Pro, « Bientôt »
const recupLink = (act, ic, t, sub, badge) => `<button class="prow-in improw" data-act="${act}"><span class="impic" aria-hidden="true">${ic}</span><span class="grow"><span class="b sm" style="display:block">${esc(t)}</span><span class="xs mut impsub2">${esc(sub)}</span></span>${badge || ""}<span class="mut" aria-hidden="true">›</span></button>`;
function recupStep1HTML() {
  const I = S.imp, pro = RECUP_SRC.find(s => s.pro);
  return `${recupHead(1, "recupBack")}<h2 class="imph">Récupère tes anciennes séances</h2><p class="xs mut impsub">Choisis le fichier de ton ancienne appli, ou ton tableau. Rien n'est effacé : on ajoute à ton historique.</p>
    ${I.err ? `<div class="card imperr" role="alert"><b class="sm">${esc(I.err)}</b>${I.errSub ? `<p class="xs mut" style="margin:4px 0 0">${esc(I.errSub)}</p>` : ""}</div>` : ""}
    <div class="impbig">${recupFileBtn("Choisir mon fichier")}</div>
    <div class="plist">${recupLink("recupApps", "?", "Je n'ai pas encore mon fichier", "Comment le sortir de ton appli, en 3 étapes")}
      ${recupLink("recupPro", "✦", pro.t, pro.sub, `<span class="impbadge pro">PRO</span>`)}</div>`;
}
// la feuille « Je n'ai pas encore mon fichier » : toucher une appli montre ses 3 étapes
function recupAppsSheet() {
  const I = S.imp || {};
  const rows = RECUP_SRC.filter(s => !s.pro).map(s => { const on = I.open === s.k;
    return `<div class="impsrc${on ? " on" : ""}"><button class="prow-in improw impsrcrow" data-act="recupSrc" data-v="${s.k}" aria-expanded="${on}"><span class="impic" aria-hidden="true">${s.k === "t" ? "▦" : s.k === "c" ? "＋" : esc(s.t[0])}</span>
      <span class="grow"><span class="b sm" style="display:block">${esc(s.t)}</span><span class="xs mut impsub2">${esc(s.sub)}</span></span><span class="mut" aria-hidden="true">${on ? "⌄" : "›"}</span></button>
      ${on ? `<div class="imphow"><ol>${s.how.map(h => `<li class="sm">${esc(h)}</li>`).join("")}</ol>${recupFileBtn("Choisir le fichier")}</div>` : ""}</div>`; }).join("");
  return `<div class="imp" data-u="muscu"><h2 style="margin:0 0 2px">D'où viennent tes séances ?</h2><p class="xs mut" style="margin:0 0 10px">Touche ton ancienne appli : on te dit comment sortir le fichier.</p>
    <div class="plist impsrcs">${rows}</div>
    <button class="ghost" style="width:100%;margin-top:8px" data-act="closeSheet">Fermer</button></div>`;
}
function recupBientotHTML() {
  return `${recupHead(1, "recupHome")}<h2 class="imph">Captures, PDF, notes, carnet <span class="impbadge pro">PRO</span></h2>
    <div class="card"><p class="sm" style="margin:0 0 6px"><b>Bientôt.</b> Cette façon de récupérer tes séances n'est pas encore prête.</p>
    <p class="xs mut" style="margin:0">En attendant : si ton ancienne appli sait sortir un fichier, choisis-le. Un tableau marche aussi.</p></div>
    <button class="sec" style="width:100%;margin-top:10px" data-act="recupHome">Retour</button>`;
}
// « Quelle colonne contient quoi ? » : rempli avec ce qu'on a deviné, chaque colonne avec un exemple tiré du fichier. Ouvert par « Corriger » (aperçu),
// ou tout seul s'il manque une colonne indispensable (elle est alors mise en avant).
const recupDraft = () => { const I = S.imp, f = I.fix || {}; return { cols: Object.assign({}, f.cols || I.R0.cols), df: f.df ?? null, unit: f.unit || null }; };
// une correction par rapport à ce qu'on a deviné ? (« Remettre comme deviné » ne s'affiche que dans ce cas)
const recupChanged = d => { const g = S.imp.R0.cols; return d.df != null || !!d.unit || Object.keys(Object.assign({}, g, d.cols)).some(k => g[k] !== d.cols[k]); };
function recupColsHTML() {
  const I = S.imp, R = I.R0, d = I.dr || (I.dr = recupDraft()), c = d.cols;
  const sample = i => { const r = R.rows.find(x => String(x[i] ?? "").trim()); return r ? String(r[i]).trim() : ""; };
  const miss = IMP.colsMissing(c), need = k => miss.includes(k) || (miss.includes("chiffre") && (k === "charge" || k === "reps"));
  const opt = k => `<select data-recup="col" data-k="${k}" aria-label="Colonne ${esc(IMP.FIELDS.find(f => f[0] === k)[1])}"${need(k) ? ' aria-invalid="true"' : ""}><option value="">—</option>${R.hdr.map((h, i) => { const x = sample(i); return `<option value="${i}"${h ? ' translate="no"' : ""} ${c[k] === i ? "selected" : ""}>${esc(h || `Colonne ${i + 1}`)}${x ? ` · ${esc(x.slice(0, 18))}` : ""}</option>`; }).join("")}</select>`;
  const seg = (k, lab, opts) => `<div class="segtabs impseg impcolseg" role="radiogroup" aria-label="${lab}">${opts.map(([v, l, on]) => `<button role="radio" aria-checked="${on}" class="${on ? "on" : ""}" data-act="recupFixSet" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</div>`;
  // ordre de la date : seulement quand elle est écrite en chiffres (03/04/2024), avec ce que ça donne
  const di = c.date != null ? IMP.dateInfo(R.rows.map(r => r[c.date])) : { ex: null }, df = d.df ?? (R.reader === "csvNotreTableau" ? true : di.df), dd = di.ex && IMP.date(di.ex, df);
  const dateSeg = di.ex ? seg("df", "Ordre de la date", [["1", "jour / mois", df], ["0", "mois / jour", !df]]) + `<p class="xs mut impcolex"><span translate="no">${esc(di.ex.split(/[ ,T]/)[0])}</span> = <span>${dd ? new Date(dd.t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "pas une date"}</span></p>` : "";
  // unité : ce que dit le fichier (kg si rien n'est écrit), ou le choix de la personne pour tout le fichier
  const ui = IMP.unitInfo(IMP.reread(Object.assign({}, R, { rows: R.rows.slice(0, 300) }), { cols: c }).sets), mix = ui.units.length > 1, u = d.unit || (mix ? "" : ui.units[0] === "lb" ? "lb" : "kg");
  const unitSeg = c.charge != null ? seg("unit", "Unité des poids", [...(mix ? [["", "comme écrit", !u]] : []), ["kg", "kg", u === "kg"], ["lb", "lb", u === "lb"]]) : "";
  I.g = { df: di.ex ? (R.reader === "csvNotreTableau" ? true : di.df) : null, unit: mix ? "" : ui.units[0] === "lb" ? "lb" : "kg" }; // ce qu'on a deviné : le re-choisir n'est pas une correction
  const row = ([k, l]) => `<label class="impcol${need(k) ? " need" : ""}"><span class="sm b">${esc(l)}</span>${opt(k)}</label>${k === "date" ? dateSeg : k === "charge" ? unitSeg : ""}`;
  const F = IMP.FIELDS.filter(f => R.fields.includes(f[0])), isMain = f => ["date", "exercice", "charge", "reps"].includes(f[0]), main = F.filter(isMain), more = F.filter(f => !isMain(f));
  const set = more.filter(f => c[f[0]] != null); // repliées par défaut : la ligne dit lesquelles sont déjà remplies
  const lack = [miss.includes("date") && "la date", miss.includes("exercice") && "l'exercice", miss.includes("chiffre") && "la charge ou les reps"].filter(Boolean);
  return `${recupHead(I.plan ? 2 : 1, "recupColsBack")}<h2 class="imph">Quelle colonne contient quoi ?</h2>
    ${lack.length ? `<p class="sm impneed" role="alert">Il nous manque ${lack.length > 1 ? lack.slice(0, -1).join(", ") + " et " + lack[lack.length - 1] : lack[0]} : montre-nous la bonne colonne.</p>` : `<p class="xs mut impsub">Voici ce qu'on a deviné dans « ${I.file ? esc(recupTel(I.file)) : "ton fichier"} ». Change ce qui ne va pas.</p>`}
    <div class="card impcols">${main.map(row).join("")}<details class="impmore"${I.more ? " open" : ""}><summary class="xs mut">Autres colonnes${set.length ? ` · déjà ${set.length > 1 ? "trouvées" : "trouvée"} : ${set.map(f => esc(f[1].toLowerCase())).join(", ")}` : ""}</summary>${more.map(row).join("")}</details></div>
    <button style="width:100%;margin-top:10px" data-act="recupColsOk" ${miss.length ? "disabled" : ""}>Voir le résultat</button>
    ${recupChanged(d) ? `<button class="ghost" style="width:100%;margin-top:6px" data-act="recupFixReset">Remettre comme deviné</button>` : ""}`;
}
// aperçu, pour tout fichier : une ligne discrète vers les colonnes déjà remplies
const recupFixLink = `<button class="linkbtn impfix" data-act="recupFix">Quelque chose ne va pas ? <u>Corriger</u></button>`;
function recupStep2HTML() {
  const I = S.imp, P = I.plan || recupPlan(), add = P.add, n = add.length;
  const sure = P.names.filter(x => I.map[x] && I.map[x].sure).length, todo = P.names.length - sure;
  const known = I.R.reader !== "tableau";
  if (!n) return `${recupHead(2, "recupHome")}<h2 class="imph">Voici ce qu'on a trouvé</h2>
    <div class="card"><p class="sm" style="margin:0">${P.dup.length ? `${P.dup.length > 1 ? `Les ${P.dup.length} séances de ce fichier sont` : "La séance de ce fichier est"} déjà dans ton historique : rien à ajouter.` : "On n'a trouvé aucune séance avec une date et des chiffres dans ce fichier."}</p></div>
    ${P.dup.length ? "" : recupFixLink}<button class="sec" style="width:100%;margin-top:10px" data-act="recupHome">Choisir un autre fichier</button>`;
  const t0 = add[0].start, t1 = add[n - 1].start, per = recupMois(t0) === recupMois(t1) ? `en ${recupMois(t0)}` : `de ${recupMois(t0)} à ${recupMois(t1)}`;
  // unité : un exemple concret, pris sur l'exercice le plus fréquent (sa série la plus lourde)
  const cnt = {}; add.forEach(w => w.ex.forEach(e => { cnt[e.name] = (cnt[e.name] || 0) + e.sets.length; }));
  const exs = add.flatMap(w => w.ex).filter(e => e.sets.some(s => s._raw > 0)).sort((a, b) => cnt[b.name] - cnt[a.name]);
  const top = exs[0], ss = top ? top.sets.filter(s => s._raw > 0).sort((a, b) => b._raw - a._raw)[0] : null, ui = IMP.unitInfo(I.R.sets), u = ss ? ss._u : "kg";
  const exTxt = ss ? `${esc(recupTel(top.name))}, ${recupNum(ss._raw)}${u === "lb" ? " lb" : ""} × ${ss.r || 0}${u === "lb" ? ` = ${recupNum(ss.w)} kg` : ""}` : "";
  const unitCard = ss ? `<div class="card impline"><span class="impic2" aria-hidden="true">⚖️</span><p class="sm" style="margin:0">Poids lus en <b>${u === "lb" ? "lb" : "kg"}</b>${ui.said && !(I.fix && I.fix.unit) ? ", comme écrit dans le fichier" : ""}. Exemple : ${exTxt}. <button class="linkbtn" data-act="recupFlip" data-v="${u === "lb" ? "kg" : "lb"}">${u === "lb" ? "C'était en kg ?" : "C'était en lb ?"}</button></p></div>` : "";
  const dupCard = P.dup.length ? `<div class="card impline"><span class="impic2" aria-hidden="true">↺</span><p class="sm" style="margin:0"><b>${recupPl(P.dup.length, "séance est", "séances sont")}</b> déjà dans ton historique : on ${P.dup.length > 1 ? "les" : "la"} laisse, pas de doublon.</p></div>` : "";
  const W = P.weird, wtxt = x => x.why === "date" ? `séance « ${esc(recupTel(x.w.name))} », datée du ${recupDate(x.w.start)}` : `${esc(recupTel(x.e.name))}, ${x.why === "charge" ? recupKg(x.s.w) : x.why === "reps" ? `${x.s.r} reps` : x.why === "duree" ? `${Math.round(x.s.sec / 60)} min` : `${recupNum(x.s.km)} km`} le ${recupDate(x.w.start)}`;
  const weirdCard = W.length ? `<div class="card impline impweird"><span class="impic2" aria-hidden="true">?</span><div class="grow"><p class="sm" style="margin:0"><b>${recupPl(W.length, "valeur bizarre", "valeurs bizarres")} :</b> ${wtxt(W[0])}${W.length > 1 ? "…" : "."} On ne corrige rien tout seul.</p>
      ${W.length > 1 ? `<details><summary class="xs mut">Voir les ${W.length}</summary><ul class="xs">${W.slice(0, 30).map(x => `<li>${wtxt(x)}</li>`).join("")}</ul></details>` : ""}
      <div class="segtabs impseg" role="radiogroup" aria-label="Valeurs bizarres"><button role="radio" aria-checked="${!I.weirdSkip}" class="${I.weirdSkip ? "" : "on"}" data-act="recupWeird" data-v="0">${W.length > 1 ? "Les ajouter telles quelles" : "L'ajouter telle quelle"}</button><button role="radio" aria-checked="${!!I.weirdSkip}" class="${I.weirdSkip ? "on" : ""}" data-act="recupWeird" data-v="1">${W.length > 1 ? "Les" : "La"} laisser de côté</button></div></div></div>` : "";
  const nSets = add.reduce((a, w) => a + w.ex.reduce((b, e) => b + e.sets.length, 0), 0), nWu = add.reduce((a, w) => a + w.ex.reduce((b, e) => b + e.sets.filter(s => s.wu).length, 0), 0);
  const skipped = I.R.sets.filter(s => !IMP.useful(s)).length;
  return `${recupHead(2, "recupHome")}${known ? `<p class="xs impok">✓ Fichier reconnu</p>` : ""}<h2 class="imph">Voici ce qu'on a trouvé</h2>
    <div class="imphero"><div class="imphn">${recupPl(n, "séance", "séances")}</div><div class="xs imphp">${per} · ${recupPl(nSets, "série", "séries")}${nWu ? ` dont ${nWu} d'échauffement` : ""}</div>
      <div class="imptiles"><div><b>${P.names.length}</b><span>exercice${P.names.length > 1 ? "s" : ""}</span></div><div><b>${sure}</b><span>reconnu${sure > 1 ? "s" : ""}</span></div><div><b>${todo}</b><span>à vérifier</span></div></div></div>
    ${unitCard}${dupCard}${weirdCard}
    ${skipped ? `<p class="xs mut" style="margin:6px 4px">${recupPl(skipped, "ligne sans date ou sans chiffre est laissée", "lignes sans date ou sans chiffre sont laissées")} de côté.</p>` : ""}
    ${recupFixLink}<p class="xs mut c" style="margin:4px 0 6px">Rien n'est encore ajouté.</p><button style="width:100%" data-act="recupNext">Continuer</button>`;
}
function recupExRow(name, i) {
  const m = S.imp.map[name], g = m.create && EX_GROUPS.find(x => x.key === m.create.grp), to = m.create ? `<span class="impnew">✓ Créer le mien</span><span class="xs mut" style="display:block">${esc(g ? g.label : `comme ${recupExName(m.create.like)}`)}</span>` : m.id ? `<b class="sm">${esc(recupExName(m.id))}</b>${m.avant ? `<span class="xs mut impavant">Comme la dernière fois</span>${m.neuf ? `<span class="xs impavant">Plutôt : ${esc(recupExName(m.neuf))} ?</span>` : ""}` : ""}` : `<span class="impnew">＋ Créer le mien</span>`;
  return `<button class="prow-in improw impex" data-act="recupEx" data-v="${i}"><span class="grow xs mut impfrom" translate="no">${esc(name)}</span><span class="mut" aria-hidden="true">→</span><span class="grow impto">${to}</span></button>`;
}
function recupStep3HTML() {
  const I = S.imp, P = I.plan, names = P.names, miss = names.filter(n => !I.map[n].id && !I.map[n].create).length, todo = names.map((n, i) => [n, i]).filter(([n]) => !I.map[n].sure), ok = names.map((n, i) => [n, i]).filter(([n]) => I.map[n].sure);
  return `${recupHead(3, "recupBack2")}<h2 class="imph">${todo.length ? recupPl(todo.length, "exercice à vérifier", "exercices à vérifier") : "Tous tes exercices sont reconnus"}</h2>
    <p class="xs mut impsub">${miss === todo.length && miss ? `On ne ${miss > 1 ? "les" : "l'"}${miss > 1 ? " " : ""}a pas chez nous : touche ${miss > 1 ? "chaque" : "la"} ligne pour choisir un exercice ou créer le tien.` : miss ? "On a proposé les nôtres. Touche les lignes « ＋ Créer le mien » pour les régler ; garde ou change les autres." : todo.length ? "On a proposé les nôtres. Touche une ligne pour changer, ou garde tout." : "Tu peux quand même changer une ligne."}</p>
    ${todo.length ? `<div class="plist">${todo.map(([n, i]) => recupExRow(n, i)).join("")}</div>` : ""}
    ${ok.length ? `<details class="impok2"${todo.length ? "" : " open"}><summary class="xs mut">${ok.length > 1 ? `Voir les ${ok.length} reconnus` : "Voir celui qu'on a reconnu"}</summary><div class="plist">${ok.map(([n, i]) => recupExRow(n, i)).join("")}</div></details>` : ""}
    <p class="xs mut c" style="margin:12px 0 6px">${recupPl(P.add.length, "séance sera ajoutée", "séances seront ajoutées")} à ton historique, avec l'étiquette « importée ».</p>
    <button style="width:100%" data-act="recupAdd">Ajouter à mon historique</button>`;
}
// feuille « changer l'exercice » : recherche dans tout le catalogue, ou « Créer le mien »
function recupExSheet() {
  const I = S.imp, name = I.plan.names[I.exAt], m = I.map[name];
  if (I.exCreate) {
    const sug = m.id && !m.create ? m.id : (recupMatch(name).id || null);
    return `<div class="implong"><h2 style="margin:0 0 4px">Créer « ${esc(recupTel(name))} »</h2><p class="xs mut" style="margin:0 0 12px">Il sera dans tes exercices, avec son historique. Il travaille surtout :</p>
      ${sug ? `<button class="sec" style="width:100%;margin-bottom:8px" data-act="recupCreate" data-v="like">Comme ${esc(recupExName(sug))}</button>` : ""}
      <div class="chips">${EX_GROUPS.map(g => `<button class="chip" data-act="recupCreate" data-v="${g.key}">${esc(g.label)}</button>`).join("")}</div>
      <button class="ghost" style="width:100%;margin-top:12px" data-act="recupExBack">Retour</button></div>`;
  }
  return `<div class="implong"><h2 style="margin:0 0 2px" translate="no">${esc(name)}</h2><p class="xs mut" style="margin:0 0 10px">C'est lequel chez nous ?</p>${I.need ? `<p class="sm impneed" role="alert">Il manque celui-là : choisis un exercice, ou crée le tien.</p>` : ""}
    <input id="impq" placeholder="Cherche un exercice" autocomplete="off" data-recup="q" value="${esc(I.q || "")}">
    <div class="wmenu impres" id="impres" style="margin-top:6px">${recupResHTML()}</div>
    <button class="sec" style="width:100%;margin-top:10px" data-act="recupExNew">＋ Créer « ${esc(recupTel(name))} »</button>
    <button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button></div>`;
}
function recupResHTML() {
  const I = S.imp, name = I.plan.names[I.exAt], q = (I.q || "").trim() || String(name).replace(/\([^)]*\)/g, " ");
  const list = exSearch(recupItems().items, { q, tab: "all" }, typeof exUseStats === "function" ? exUseStats() : {}).slice(0, 25);
  const cur = I.map[name] && I.map[name].id, m = I.map[name], by = recupItems().byId;
  // une ligne redemandée : l'ancien choix et celui qu'on propose maintenant, en haut de la liste
  if (m && m.avant && !(I.q || "").trim()) { const top = [m.neuf, m.id].map(id => id && by[id]).filter(Boolean); list.unshift(...top); for (let i = list.length - 1; i >= top.length; i--) if (top.includes(list[i])) list.splice(i, 1); }
  return list.length ? list.map(x => `<button data-act="recupExPick" data-v="${esc(x.id)}" class="${x.id === cur ? "on" : ""}">${esc(recupSien(x.id) ? recupTel(x.name) : x.name)}${x.id === cur ? " ✓" : ""}</button>`).join("")
    : `<p class="xs mut">Rien trouvé : essaie un autre mot, ou crée le tien.</p>`;
}
function recupDoneHTML() {
  const L = S.imp.done || {};
  return `<div class="impdone"><h2 class="c" style="margin:6px 0 0">C'est fait</h2><div class="impcup" aria-hidden="true">🏆</div>
    <div class="imphn c" style="color:var(--txt)">${recupPl(+L.n || 0, "séance ajoutée", "séances ajoutées")}</div>
    <p class="xs mut c" style="margin:4px 12px 14px">Tes records et tes courbes sont recalculés. ${L.n > 1 ? "Chaque séance" : "Elle"} porte la petite étiquette « importée ».</p>
    <div class="plist"><button class="prow-in improw" data-act="recupRecs"><span class="impic" aria-hidden="true">🏆</span><span class="grow"><span class="sm b" style="display:block">${L.rec ? recupPl(L.rec, "record retrouvé", "records retrouvés") : "Tes records sont recalculés"}</span>${L.recEx ? `<span class="xs mut">dont ${esc(L.recEx)}</span>` : ""}</span><span class="mut" aria-hidden="true">›</span></button>
      <button class="prow-in improw" data-act="recupCurves"><span class="impic" aria-hidden="true">📈</span><span class="grow sm b">Voir mes courbes</span><span class="mut" aria-hidden="true">›</span></button></div></div>
    <button class="linkbtn impundo" data-act="recupUndo" data-v="${esc(L.id || "")}">Annuler cet import (possible ${RECUP_JOURS} jours)</button>
    <button style="width:100%" data-act="recupSeeHist">Voir mon historique</button>`;
}
// porte d'entrée (option C) : carte sur l'historique vide (ui.js, sessionsListHTML)
const recupEmptyHTML = () => `<div class="imphero impempty" data-u="muscu"><div class="b">Retrouve tes records d'avant</div><p class="xs">Ajoute le fichier de ton ancienne appli : tes séances, records et courbes arrivent ici.</p><button class="imponhero" data-act="recupGo" data-v="hist">Récupérer mon historique</button></div>`;
// porte d'entrée (option C) : l'étape « Tu viens d'une autre appli ? », prête pour le questionnaire du début (il n'existe pas encore)
const recupEtapeHTML = () => `<div class="msetape" data-u="muscu"><h2 class="mstitre">Tu viens d'une autre appli ?</h2><p class="xs mut mssub">On récupère tes anciennes séances pour garder tes records.</p>
  <div class="msq" role="list">${[...RECUP_SRC.slice(0, 2).map(x => [x.k, "Oui, " + x.t]), ["t", "Oui, une autre / un tableau"], ["", "Non, je commence ici"]].map(([k, l]) => `<button class="msqopt" data-act="recupEtape" data-v="${k}">${esc(l)}</button>`).join("")}</div></div>`;
// Profil › Mes données : l'entrée et le dernier import qu'on peut encore annuler
function recupProfilHTML() {
  const now = Date.now(), L = (recupDoc().lots || []).filter(l => !l.undone && now - l.at < RECUP_JOURS * 864e5).slice(-1)[0];
  return `<button class="sec" style="width:100%;margin-top:8px" data-act="recupGo" data-v="profile">Récupérer mon historique</button>
    ${L ? `<p class="xs mut" style="margin:6px 0 0">Import du ${recupDate(L.at)} : ${recupPl(+L.n || 0, "séance", "séances")}. <button class="linkbtn" data-act="recupUndo" data-v="${esc(L.id)}">Annuler cet import</button></p>` : ""}`;
}

// ---------- lire un fichier ----------
// fichier non lisible : ce que c'est, et quoi faire (jamais « erreur » tout court)
function recupErrTxt(t, name, lu) { // lu : la lecture a été essayée et n'a rien donné
  const ext = (/\.([a-z0-9]+)$/i.exec(name || "") || [])[1]; const x = (ext || "").toLowerCase();
  if (/^(xlsx?|numbers|ods)$/.test(x) || (/^PK\x03\x04/.test(t) && x !== "zip")) return ["Ce tableau n'est pas encore en CSV", "Ouvre-le dans Excel, Numbers ou Google Sheets, puis Fichier › Exporter (ou Télécharger) › CSV. Choisis ensuite le fichier CSV ici."];
  if (x === "zip") return ["Ce fichier est compressé (zip)", "Touche-le dans Fichiers pour l'ouvrir, puis choisis ici le fichier CSV qui est dedans."];
  if (x === "pdf" || /^%PDF/.test(t) || /^(png|jpe?g|heic|webp|gif)$/.test(x)) return ["On ne lit pas encore les PDF ni les images", "Choisis plutôt le fichier CSV sorti de ton appli. Tu ne l'as pas ? Touche « Je n'ai pas encore mon fichier »."];
  if (!lu) return null;
  if (!t.trim()) return ["Ce fichier est vide", "Refais l'export dans ton ancienne appli, puis choisis le nouveau fichier."];
  return ["On n'a pas trouvé de séances dans ce fichier", "Il faut un fichier CSV avec une ligne par série : une date, un exercice et des chiffres. Tu ne l'as pas ? Touche « Je n'ai pas encore mon fichier »."];
}
function recupText(text, name) {
  const I = S.imp || (S.imp = { step: 1 }); I.file = name || ""; I.err = I.errSub = null; I.map = I.auto = I.base = null; I.plan = null; I.fix = null; I.dr = null; I.more = false; I.weirdSkip = false; S.impItems = null;
  const t = String(text || "");
  if (/^\s*[{[]/.test(t) && typeof DON !== "undefined" && DON.unpack(t)) { I.err = "C'est une sauvegarde de l'app"; I.errSub = "Pour la remettre : Réglages › Compte et données › « Restaurer »."; I.step = 1; S.tab = "recup"; render(); return false; }
  const bad = recupErrTxt(t, I.file); if (bad) { [I.err, I.errSub] = bad; I.step = 1; S.tab = "recup"; S.sheet = null; window.scrollTo(0, 0); render(); return false; } // PDF, image, Excel, zip : jamais lus comme un tableau
  const R = IMP.read(t); I.R = I.R0 = R; // la lecture devinée reste en mémoire le temps de l'assistant (« Corriger », « Remettre comme deviné »)
  if (R.ok) { I.step = 2; recupPlan(); } // deviné : droit à l'aperçu, appli connue ou tableau
  else if (R.hdr.length >= 2 && R.rows.length && (R.cols.date != null || R.cols.exercice != null || R.cols.charge != null || R.cols.reps != null)) I.step = "cols"; // il manque une colonne indispensable
  else { I.step = 1; [I.err, I.errSub] = recupErrTxt(t, I.file, true); }
  S.tab = "recup"; S.sheet = null; window.scrollTo(0, 0); render(); return true;
}
// le message d'abord, la lecture une fois qu'il est vraiment à l'écran (l'app iPhone passe aussi par ici, pont importText)
function recupAttend() { const I = S.imp || (S.imp = { step: 1 }); I.err = I.errSub = null; I.step = "lit"; S.tab = "recup"; S.sheet = null; window.scrollTo(0, 0); render(); }
function recupRate() { if (S.imp) S.imp.step = 1; render(); toast("Fichier illisible"); }
function recupLire(lis, name) {
  try { recupAttend(); } catch (e) { console.error(e); } let fait = false; const va = () => { if (fait) return; fait = true; try { recupText(lis(), name); } catch (e) { console.error(e); recupRate(); } };
  requestAnimationFrame(() => setTimeout(va, 30)); setTimeout(va, 600); return true; // écran caché : pas de dessin, on lit quand même
}
function recupReadFile(f) {
  if (!f) return; if (f.size > 30 * 1024 * 1024) { toast("Fichier trop gros (plus de 30 Mo)"); return; }
  const r = new FileReader(); r.onload = () => recupLire(() => IMP.decode(new Uint8Array(r.result)), f.name); r.onerror = () => toast("Fichier illisible"); r.readAsArrayBuffer(f);
}

// ---------- ajouter à l'historique (en une fois), annuler ----------
// écrit plusieurs documents d'un coup (null = retiré), marqués à synchroniser ; même chemin que « Restaurer » (donnees.js, donWrite) :
// un seul enregistrement sur l'appareil quand le stockage le permet, sinon document par document
function recupPut(docs) {
  const ids = Object.keys(docs), now = Date.now();
  if (!Store.meta || typeof Store.persist !== "function") { ids.forEach(k => (docs[k] == null ? Store.del(k) : Store.set(k, docs[k]))); return; }
  if (Store.fresh) Store.fresh(); // autre onglet (24/12)
  ids.forEach(k => { Store.docs[k] = docs[k]; Store.meta.upd[k] = now; Store.meta.dirty[k] = true; });
  Store.persist(); Store.emit(); if (typeof Sync !== "undefined") Sync.soon();
}
function recupCommit() {
  const I = S.imp, P = I.plan, lot = "imp-" + uid(), now = Date.now(), ids = [], cx = [], idOf = Object.create(null);
  const doc = clone(recupDoc()) || {}; doc.map = Object.assign({}, doc.map || {}); doc.moi = Object.assign({}, doc.moi || {}); doc.nt = Object.assign({}, doc.nt || {}); doc.lots = (doc.lots || []).slice();
  P.names.forEach(n => {
    const m = I.map[n]; let id = m.id;
    if (m.create) { const c = m.create, like = c.like || null, grp = EX_GROUPS.find(g => g.key === c.grp);
      const r = saveCustomEx({ name: String(n).slice(0, 80), like: like || undefined, prim: like ? undefined : [(grp || EX_GROUPS[0]).muscles[0]] });
      id = r.id || null; if (id) cx.push(id); }
    else if (/^v_/.test(id) && !EX[id] && !customEx()[id] && typeof ensureVariant === "function") id = ensureVariant(id, id) || id;
    idOf[n] = id; if (!id) return;
    const auto = (I.auto && I.auto[n]) || recupMatch(n); const k = recupCle(n); delete doc.nt[k]; if (m !== auto || m.create) doc.moi[k] = id; else if (!m.sure) doc.nt[k] = id; // ligne touchée : son choix, plus jamais redemandé. Jamais touchée : ce n'est pas son choix (nt, « non touché »)
    doc.map[k] = id;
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
  // deux lignes du même exercice réunies (exreunis.js) : un seul record, comme dans Progrès
  const vusR = new Set(); let rec = 0, recEx = "", recN = -1; [...new Set(Object.values(idOf).filter(Boolean))].forEach(id => { const kR = hjKey(id); if (mtOf(id) !== "wr" || vusR.has(kR)) return; vusR.add(kR); const sameR = hjSame(id);
    let best = null, bw = null; exerciseHistory(id, null, null, true).forEach(h => h.sets.forEach(s => { const v = e1rm(s); if (!s.wu && v > 0 && (!best || v > best.v)) { best = { v, s }; bw = h.wid; } }));
    if (best && put[bw]) { rec++; const n = ids.reduce((a, k) => a + (put[k].ex.some(e => sameR(e.id)) ? 1 : 0), 0); if (n > recN) { recN = n; recEx = `${recupExName(id)} ${recupKg(best.s.w)}`; } } });
  S.impItems = null; I.done = { id: lot, n: ids.length, rec, recEx }; I.step = 4;
  return I.done;
}
function recupUndoGo(id) {
  const doc = clone(recupDoc()) || {}, L = (doc.lots || []).find(l => l.id === id); if (!L) return 0;
  const cx = Array.isArray(L.cx) ? L.cx : [], now = Date.now(), gone = Object.keys(Store.docs).filter(k => k.startsWith("w-") && Store.docs[k] && Store.docs[k].imp === id && !Store.docs[k].fix), out = {}; // corrigées à la main (« Modifier », 23/12) : gardées
  gone.forEach(k => { out[k] = null; });
  // exercices créés par cet import : retirés s'ils ne servent plus nulle part (leurs séances viennent de partir)
  const used = new Set(); Object.keys(Store.docs).forEach(k => { const w = Store.docs[k]; if (k.startsWith("w-") && w && !(k in out)) (w.ex || []).forEach(e => used.add(e.id)); });
  const prog = clone(Store.get("program", {})); let pc = false;
  // … ni ajoutés depuis à une séance du programme, à un autre programme ou à des réglages
  const ailleurs = JSON.stringify(Object.keys(Store.docs).filter(k => !k.startsWith("w-") && k !== "imports").map(k => k === "program" ? Object.assign({}, prog, { customEx: null }) : Store.docs[k]));
  cx.forEach(c => { if (!used.has(c) && !ailleurs.includes(`"${c}"`) && prog.customEx && prog.customEx[c]) { prog.customEx[c] = Object.assign({}, prog.customEx[c], { deleted: true }); pc = true; } });
  if (pc) out.program = prog;
  const partis = Object.keys(doc.map).filter(k => cx.includes(doc.map[k])); [doc.map, doc.moi, doc.nt].forEach(o => Object.keys(o).forEach(k => { if (cx.includes(o[k]) || partis.includes(k)) delete o[k]; })); // seulement les noms menant à un exercice retiré : les autres choix restent, même si « map » était abîmé
  L.undone = now; out.imports = doc; recupPut(out);
  if (typeof svnSuppr === "function") gone.forEach(k => svnSuppr(k)); // leurs photos et leur mot partent aussi de l'appareil (svnPurge vérifie que la séance n'est pas revenue)
  S.impItems = null; return gone.length;
}

// double toucher : quand un toucher change l'écran ou la feuille, le 2e (80 à 350 ms après, au même endroit) tombait sur ce qui vient d'apparaître : un exercice choisi, « Annuler cet import »… On l'ignore.
// Un toucher rapide à un autre endroit, lui, passe.
// L'heure est celle du toucher, pas de son traitement : un import long ne trompe pas la règle.
let recupT = -1e4, recupXY = [0, 0], recupV = [];
const recupVue = () => [S.tab, S.imp && S.imp.step, S.sheet, S.imp && S.imp.exCreate];
document.addEventListener("click", ev => { if (!ev.isTrusted) return; const v = recupVue();
  if (ev.timeStamp - recupT < 400 && Math.hypot(ev.clientX - recupXY[0], ev.clientY - recupXY[1]) < 40 && v.some((x, i) => x !== recupV[i])) { ev.stopPropagation(); ev.preventDefault(); return; }
  if (S.tab === "recup") { recupT = ev.timeStamp; recupXY = [ev.clientX, ev.clientY]; recupV = v; } }, true);

Object.assign(ACT, {
  recupGo: el => { S.imp = { step: 1, from: (el && el.dataset && el.dataset.v) || "profile" }; S.impItems = null; S.sheet = null; S.tab = "recup"; window.scrollTo(0, 0); render(); },
  recupEtape: el => { const k = el.dataset.v; if (!k) { toast("D'accord : tu commences ici"); return; } S.imp = { step: 1, open: k, from: "profile" }; S.tab = "recup"; S.sheet = recupAppsSheet; render(); },
  recupBack: () => { const f = S.imp && S.imp.from; S.imp = null; if (f === "hist") ACT.tab({ dataset: { v: "progress", sub: "seances" } }); else ACT.tab({ dataset: { v: "profile" } }); },
  recupHome: () => { const I = S.imp || {}; S.imp = { step: 1, from: I.from }; window.scrollTo(0, 0); render(); },
  recupBack2: () => { S.imp.step = 2; window.scrollTo(0, 0); render(); },
  recupApps: () => { S.imp.open = null; openSheet(recupAppsSheet); },
  recupSrc: el => { const I = S.imp, k = el.dataset.v; I.open = I.open === k ? null : k; renderSheet(); },
  recupPro: () => { S.imp.err = null; S.imp.step = "bientot"; window.scrollTo(0, 0); render(); },
  recupPick: el => { if (recupInApp()) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: "pickImport" })); return; }
    const f = el && el.nextElementSibling && el.nextElementSibling.matches("input[type=file]") ? el.nextElementSibling : document.querySelector("input[data-recup=file]"); if (f) f.click(); },
  // « C'était en lb ? » : tout le fichier dans l'autre unité ; un 2e toucher revient à ce qui était lu
  recupFlip: el => { const I = S.imp, f = Object.assign({ cols: null, df: null }, I.fix); f.unit = f.unit ? null : el.dataset.v; I.fix = f; recupPlan(); render(); },
  recupWeird: el => { S.imp.weirdSkip = el.dataset.v === "1"; render(); },
  recupFix: () => { const I = S.imp; I.dr = null; I.more = false; I.step = "cols"; window.scrollTo(0, 0); render(); },
  recupFixSet: el => { const d = S.imp.dr, k = el.dataset.k, v = el.dataset.v; recupMoreSave(); if (k === "df") d.df = (v === "1") === S.imp.g.df ? null : v === "1"; else d.unit = v === S.imp.g.unit || !v ? null : v; render(); },
  recupFixReset: () => { const I = S.imp; recupMoreSave(); I.dr = { cols: Object.assign({}, I.R0.cols), df: null, unit: null }; render(); },
  recupColsBack: () => { const I = S.imp; I.dr = null; if (!I.plan) { ACT.recupHome(); return; } I.step = 2; window.scrollTo(0, 0); render(); }, // ‹ : rien n'est changé
  recupColsOk: () => { const I = S.imp, d = I.dr; if (!d || !IMP.colsOk(d.cols)) return; I.fix = recupChanged(d) ? d : null; I.dr = null; I.R = I.fix ? IMP.reread(I.R0, I.fix) : I.R0; I.step = 2; recupPlan(); window.scrollTo(0, 0); render(); },
  recupNext: () => { S.imp.step = 3; window.scrollTo(0, 0); render(); },
  recupEx: el => { const I = S.imp; I.exAt = +el.dataset.v; I.need = !!el.dataset.need; I.q = ""; I.exCreate = false; openSheet(recupExSheet); setTimeout(() => { const q = document.getElementById("impq"); if (q && !("ontouchstart" in window)) q.focus(); }, 50); },
  recupExPick: el => { const I = S.imp, n = I.plan.names[I.exAt]; I.map[n] = { id: el.dataset.v, sure: true }; closeSheet(); render(); },
  recupExNew: () => { S.imp.exCreate = true; openSheet(recupExSheet); },
  recupExBack: () => { S.imp.exCreate = false; openSheet(recupExSheet); },
  recupCreate: el => { const I = S.imp, n = I.plan.names[I.exAt], m = I.map[n], v = el.dataset.v;
    const like = v === "like" ? (m.id && !m.create ? m.id : recupMatch(n).id) : null;
    I.map[n] = { id: null, sure: true, create: like ? { like } : { grp: v } }; I.exCreate = false; closeSheet(); render(); },
  recupAdd: () => { const I = S.imp, at = I.plan.names.findIndex(n => !I.map[n].id && !I.map[n].create); // pas de proposition : la personne choisit (rien d'inventé)
    if (at >= 0) { ACT.recupEx({ dataset: { v: String(at), need: "1" } }); return; } // la feuille dit ce qui manque (avant : un message passager qui cachait ses boutons)
    recupCommit(); window.scrollTo(0, 0); render(); },
  recupRecs: () => { S.imp = null; S.progSub = "records"; S.recTab = "moi"; ACT.tab({ dataset: { v: "progress", sub: "exos" } }); S.progSub = "records"; render(); },
  recupCurves: () => { S.imp = null; S.progSub = null; ACT.tab({ dataset: { v: "progress", sub: "exos" } }); },
  recupSeeHist: () => { S.imp = null; S.progSub = null; S.progCal = false; ACT.tab({ dataset: { v: "progress", sub: "seances" } }); },
  recupUndo: el => { const id = el.dataset.v, L = (recupDoc().lots || []).find(l => l.id === id); if (!L || L.undone) return;
    const mine = Object.keys(Store.docs).filter(k => k.startsWith("w-") && Store.docs[k] && Store.docs[k].imp === id), kept = mine.filter(k => Store.docs[k].fix).length, out = kept ? mine.length - kept : L.n;
    openSheet(() => `<div><h2 style="margin:0 0 4px">Annuler cet import ?</h2><p class="sm" style="margin:0 0 6px">${!out ? "Tu as corrigé toutes les séances de cet import : elles restent dans ton historique." : out > 1 ? `${kept ? out : `Les ${out}`} séances importées le ${recupDate(L.at)} seront retirées de ton historique, avec leurs records.` : `La séance importée le ${recupDate(L.at)} sera retirée de ton historique, avec ses records.`}</p>${out && kept ? `<p class="sm" style="margin:0 0 6px"><b>${kept > 1 ? `Les ${kept} séances que tu as corrigées restent` : "La séance que tu as corrigée reste"}</b> dans ton historique.</p>` : ""}
      <p class="xs mut" style="margin:0 0 12px">Tes autres séances ne bougent pas. ${out ? "Tu pourras refaire l'import avec le même fichier." : ""}</p>
      <div class="row" style="gap:8px"><button class="sec grow" data-act="closeSheet">Garder</button><button class="grow impred" data-act="recupUndoOk" data-v="${esc(id)}">Retirer</button></div></div>`); },
  recupUndoOk: el => { const n = recupUndoGo(el.dataset.v); closeSheet(); S.imp = null; toast(`Import annulé : ${recupPl(n, "séance retirée", "séances retirées")}`); if (S.tab === "recup") ACT.tab({ dataset: { v: "profile" } }); else render(); },
});
if (typeof NAV_OF !== "undefined") NAV_OF.recup = "progress"; // onglet allumé : Progrès, là où vit l'historique (et où l'on arrive à la fin)
// « Autres colonnes » reste ouvert si la personne l'a ouvert
function recupMoreSave() { const d = document.querySelector(".impmore"); if (S.imp) S.imp.more = !!(d && d.open); }
// fichier choisi (web), colonnes du tableau, recherche d'un exercice
document.addEventListener("change", ev => { const el = ev.target; if (!el || !el.dataset) return;
  if (el.dataset.recup === "file") { const f = el.files && el.files[0]; el.value = ""; recupReadFile(f); }
  else if (el.dataset.recup === "col" && S.imp && S.imp.dr) { const k = el.dataset.k, c = S.imp.dr.cols; if (el.value === "") delete c[k]; else c[k] = +el.value;
    recupMoreSave();
    // blur : render() attend tant qu'une liste a le focus (sans lui, « Voir le résultat » ne se mettait à jour qu'après un toucher ailleurs)
    el.blur(); render(); if (!("ontouchstart" in window)) { const s = document.querySelector(`select[data-recup=col][data-k="${k}"]`); if (s) s.focus(); } } });
document.addEventListener("input", ev => { const el = ev.target; if (!el || !el.dataset || el.dataset.recup !== "q" || !S.imp) return; S.imp.q = el.value; const r = document.getElementById("impres"); if (r) r.innerHTML = recupResHTML(); });
