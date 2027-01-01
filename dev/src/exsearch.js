// ===================== RECHERCHE D'EXERCICES (bloc « Exercices », livraison 2, 30/11) =====================
// Même logique et mêmes cas de test que l'app iPhone (mobile/src/data/exsearch.ts, exsearch.cases.json, testexsearch.py).
// Idées : d'autres applis (noms qui varient → anglais + synonymes), une autre appli (fautes tolérées), une autre appli (récents en premier).
const EX_PARTS = Object.entries(MUSCLES).reduce((o, [m, v]) => { (o[v[1]] = o[v[1]] || []).push(m); return o; }, {});
const EX_GROUPS = [
  { key: "pecs", label: "Pecs", muscles: ["pec_up", "pec_mid"] },
  { key: "dos", label: "Dos", muscles: ["lats", "teres", "traps_up", "traps_mid", "traps_low", "erectors"] },
  { key: "epaules", label: "Épaules", muscles: ["delt_ant", "delt_lat", "delt_post", "rot_cuff"] },
  { key: "biceps", label: "Biceps", muscles: ["biceps_long", "biceps_short", "brachialis", "brachioradialis", "forearm"] },
  { key: "triceps", label: "Triceps", muscles: ["triceps_long", "triceps_latmed"] },
  { key: "jambes", label: "Jambes", muscles: ["quads", "hamstrings", "glutes_max", "glutes_med", "adductors", "calves"] },
  { key: "abdos", label: "Abdos", muscles: ["abs", "obliques"] },
];
// feuille « Filtres » (maquette B1 inspiré d'une autre appli, validée par Vuthy le 09/12) : catégorie, lieu, matériel (les pastilles de matériel y sont déplacées)
const EX_EQ_PILLS = [["barre", "Barre"], ["halteres", "Haltères"], ["kettlebell", "Kettlebell"], ["poulie", "Poulie"], ["machine", "Machine"], ["elastique", "Élastique"], ["corps", "Poids du corps"], ["autre", "Autre"]];
const EX_CATS = [[null, "Tout"], ["muscu", "Musculation"], ["calisthenie", "Poids du corps"], ["cardio", "Cardio"], ["hiit", "HIIT / circuit"], ["mobilite", "Mobilité"], ["halterophilie", "Haltérophilie"], ["sports", "Sports"]];
const EX_LIEUX = [[null, "Partout"], ["salle", "Salle"], ["maison", "🏠 Maison"], ["sans", "Sans matériel"]];
// catégorie d'un exercice sans fiche du catalogue : déduite de son genre (anciens exercices de free-exercise-db, exercices perso)
const EX_KIND_RUB = { muscu: "muscu", etirement: "mobilite", cardio: "cardio", halterophilie: "halterophilie", sauts: "hiit", strongman: "muscu" };
const exRubOf = x => x.rub || EX_KIND_RUB[x.kind] || "muscu";
const exEqOf = x => x.eqx || x.eq; // matériel précis (kettlebell, élastique) quand le nom le dit, sinon le matériel de base
// lieux d'un exercice sans fiche : déduits du matériel (poids du corps et étirements partout ; haltères, kettlebell, élastique aussi à la maison)
const exLieuxOf = x => (x.lieux && x.lieux.length ? x.lieux : x.eq === "corps" || x.kind === "etirement" ? ["salle", "maison", "dehors"] : ["halteres", "kettlebell", "elastique"].includes(exEqOf(x)) ? ["salle", "maison"] : ["salle"]);
const exPopOf = x => (typeof x.pop === "number" ? x.pop : Infinity); // 1 = le plus populaire ; sans rang : après
// filtre de la feuille Filtres (catégorie, lieu, matériel) : true = l'exercice passe
const exFiltOk = (x, f) => (!f.cat || exRubOf(x) === f.cat) && (!f.lieu || (f.lieu === "sans" ? x.eq === "corps" : exLieuxOf(x).includes(f.lieu))) && (!f.eq || exEqOf(x) === f.eq);
const exNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const EX_STOP = new Set(["de", "du", "des", "la", "le", "les", "l", "a", "au", "aux", "et", "en", "sur", "avec", "d", "the", "with", "on"]);
const EX_SYN = { __proto__: null, // sans « constructor » ni les autres noms cachés de JavaScript
  rdl: ["souleve terre roumain", "romanian deadlift"], sdt: ["souleve terre", "deadlift"], dc: ["developpe couche", "bench press"],
  ohp: ["developpe militaire", "overhead press"], traction: ["pull up", "pullups", "chin up"], tractions: ["pull up", "pullups", "chin up"],
  pompe: ["push up", "pushups"], pompes: ["push up", "pushups"], gainage: ["planche", "plank"], planche: ["gainage", "plank"],
  pulldown: ["tirage vertical"], tirage: ["row", "pulldown"], rowing: ["row"], ecarte: ["fly", "flye", "flyes"], fly: ["ecarte"],
  developpe: ["press"], press: ["developpe"], elevation: ["raise"], raise: ["elevation"], souleve: ["deadlift"], deadlift: ["souleve terre"],
  fente: ["lunge"], fentes: ["lunge"], lunge: ["fente"], mollets: ["calf"], mollet: ["calf"], calf: ["mollets"], abdos: ["crunch", "abs"],
  haltere: ["dumbbell"], halteres: ["dumbbell"], dumbbell: ["haltere"], poulie: ["cable"], cable: ["poulie"], barre: ["barbell"], barbell: ["barre"],
  epaules: ["shoulder"], epaule: ["shoulder"], shoulder: ["epaule"], pecs: ["pectoraux", "chest"], chest: ["pectoraux"], dos: ["back"],
  jambes: ["leg"], fessiers: ["glute"], fessier: ["glute"], glute: ["fessier"], glutes: ["fessier"], ischios: ["hamstring"], hamstring: ["ischios"],
  quadriceps: ["quad"], quads: ["quadriceps"], triceps: ["extension triceps", "pushdown"],
};
function exDL(a, b) { // Damerau-Levenshtein : lettres inversées = 1 faute
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(Array(b.length).fill(0)));
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function exWordScore(w, toks) { // 2 = début de mot exact, 1 = une faute tolérée (1 lettre dès 4, 2 dès 8), 0 = non
  if (toks.some(t => t.startsWith(w) || (w.length >= 5 && t.includes(w)))) return 2;
  if (w.length < 4) return 0;
  const tol = w.length >= 8 ? 2 : 1;
  // la 1re lettre doit être bonne (les fautes de frappe sont presque toujours après) : beaucoup plus rapide sur 900 exercices
  return toks.some(t => t[0] === w[0] && [w.length - 1, w.length, w.length + 1].some(k => k > 0 && k <= t.length && exDL(w, t.slice(0, k)) <= tol)) ? 1 : 0;
}
function exQueryScore(words, toks) {
  let total = 0;
  for (const w of words) {
    let best = exWordScore(w, toks);
    if (best < 2) for (const ph of EX_SYN[w] || []) if (ph.split(" ").every(p => toks.some(t => t.startsWith(p)))) { best = 2; break; }
    if (!best) return 0;
    total += best;
  }
  return total;
}
// mots de chaque exercice (nom FR et traduit, anglais, synonymes, anciens noms, muscles), calculés une fois par exercice
const EX_TOK = new WeakMap();
const exTokens = x => { let t = EX_TOK.get(x); if (!t) { t = [...new Set(exNorm([x.name, x.tr || "", ...(x.en || []), ...(x.syn || []), ...(x.alt || []), ...(x.mots || []), ...x.prim.map(m => MUSCLES[m]?.[1] || ""), ...(x.mus || [])].join(" ")).split(" ").filter(Boolean))]; EX_TOK.set(x, t); } return t; };
// ---------- Tri A → Z (maquette B validée par Vuthy le 09/12) : accents ignorés (É avec E, Œ = OE), ordre alphabétique français ; même règle que l'iPhone ----------
const exAzKey = s => String(s || "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const exAzCmp = (a, b) => exAzKey(a.tr || a.name).localeCompare(exAzKey(b.tr || b.name), "fr") || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const exAzLetter = name => { const c = exAzKey(String(name || "").trim()).charAt(0).toUpperCase(); return c >= "A" && c <= "Z" ? c : "#"; }; // « # » : chiffre ou signe
function exAzSections(list) { const out = [], at = new Map();
  for (const x of list) { const l = exAzLetter(x.tr || x.name); let i = at.get(l); if (i == null) { i = out.length; at.set(l, i); out.push({ letter: l, data: [] }); } out[i].data.push(x); }
  return out; }
// ---------- une seule ligne pour le même exercice (exnoms.js : EX_MEME, 31/12) ----------
// celui que la personne a déjà fait ; si deux l'ont été, les deux restent ; sinon celui qui a la photo et le mannequin. Rien n'est fusionné.
function exUneLigne(items, stats) {
  const g = new Map(); items.forEach(x => { if (x.meme) { const a = g.get(x.meme); if (a) a.push(x); else g.set(x.meme, [x]); } });
  const out = new Set(); g.forEach(a => { if (a.length < 2) return; const f = a.filter(x => stats[x.id]), k = f.length ? f : [a.find(x => x.prem) || a[0]]; a.forEach(x => { if (!k.includes(x)) out.add(x); }); });
  return out.size ? items.filter(x => !out.has(x)) : items;
}
// ---------- l'ordre des résultats (cahier du 30/12, § 4) : même règle que mobile/src/data/exsearch.ts, mêmes cas ----------
// 1 le nom exact · 2 le mouvement de base de la famille · 3 les autres versions de ce mouvement (3.5 : sans le mot tapé dans leur nom)
// · 4 un autre nom exact, ou le nom sans son matériel · 5 les noms qui contiennent les mots (ou le muscle, si on tape un muscle) · 6 trouvé seulement par le muscle, un synonyme ou malgré une faute · 7 les étirements
const EX_VIDE = new Set([...EX_STOP, "con", "de", "del", "della", "dei", "delle", "alla", "al", "ai", "allo", "el", "los", "las", "il", "lo", "da", "do", "di", "na", "no", "com", "per", "para", "of", "to", "mit", "am", "an", "der", "die", "das", "dem", "im", "in", "auf"]);
const EX_MAT = new Set("barre barres haltere halteres poulie poulies machine machines elastique elastiques kettlebell kettlebells smith barbell dumbbell dumbbells cable cables band bands barra barras mancuerna mancuernas polea poleas maquina maquinas banda bandas elastico langhantel kurzhantel kurzhanteln kabelzug maschine multipresse multipower bilanciere manubrio manubri cavo cavi macchina halter halteres polia polias corde ez disque disques".split(" "));
const EX_ETIR = /^(etir|stretch|estir|dehn|allung|along)/;
const exMots = s => exNorm(s).split(" ").filter(w => w && !EX_VIDE.has(w));
// un mot tapé contre un mot du nom : le début, un morceau d'un mot collé (« rudern » dans « Langhantelrudern »), ou le pluriel tapé en trop
const exMotOk = (w, t) => t.startsWith(w) || (w.length >= 5 && t.includes(w)) || (w.length >= 5 && w.endsWith("s") && (t === w.slice(0, -1) || t === w.slice(0, -2)));
// le même mot, au pluriel ou au singulier (« traction » et « Tractions », « Kniebeuge » et « Kniebeugen »)
const exMotEgal = (a, b) => a === b || (a.length >= 3 && b.length >= 3 && Math.abs(a.length - b.length) === 1 && (a.startsWith(b) || b.startsWith(a)));
const exMemesMots = (a, b) => a.length === b.length && a.every(w => b.some(t => exMotEgal(w, t))) && b.every(t => a.some(w => exMotEgal(w, t)));
const EX_NM = new WeakMap();
const exNoms = x => { let n = EX_NM.get(x); if (!n) { const nom = x.tr || x.name, sans = s => String(s).replace(/\([^)]*\)/g, " "), l = [nom, x.name, ...(x.en || [])];
  n = { nom: exMots(nom), sans: exMots(sans(nom)), tous: l.map(s => exMots(sans(s))).filter(a => a.length), alias: new Set(l.concat(x.syn || [], x.alt || []).map(s => exMots(s).join(" "))), etir: x.kind === "etirement" || exMots(nom).some(t => EX_ETIR.test(t)) }; EX_NM.set(x, n); }
  return n; };
const exTousDans = (words, toks) => words.every(w => toks.some(t => exMotOk(w, t)));
const exBaseDit = (x, q) => x.base.some(t => exMots(t).join(" ") === q); // la personne a tapé le nom de la famille (exnoms.js : EX_BASE)
// famQ = la famille tapée ; scored = [{ x, s }] ; range chaque exercice dans son groupe (g)
function exRanger(scored, words, famQ) {
  const q = words.join(" "), etir = words.some(w => EX_ETIR.test(w)), mat = words.every(w => EX_MAT.has(w)); // mat : seulement un matériel (« haltères »)
  // un muscle tapé (« dos », « biceps ») : ses exercices, les plus populaires d'abord, avant les noms où le mot est là par hasard (« derrière le dos »)
  const surMus = x => (x.mus || []).some(m => exMemesMots(words, exMots(m))), mus = !famQ && scored.some(o => surMus(o.x));
  // le mouvement de base : le mot de la famille, sinon le nom qui contient les mots avec le moins de mots en plus ; à égalité, le plus populaire
  let base = null, bk = Infinity;
  if (!mus && !mat) for (const { x } of scored) { if (!x.base) continue; const n = exNoms(x);
    const k = exBaseDit(x, q) ? -1 : Math.min(Infinity, ...n.tous.filter(a => exTousDans(words, a)).map(a => a.filter(t => !words.some(w => exMotEgal(w, t))).length));
    if (k < bk || (k === bk && k < Infinity && base && exPopOf(x) < exPopOf(base))) { base = x; bk = k; } }
  const fam = famQ || (base && bk <= 0 ? base.fam : null), memeBase = x => x === base || (x.meme && x.meme === base?.meme);
  for (const o of scored) { const x = o.x, n = exNoms(x);
    o.g = mus || mat ? (n.nom.join(" ") === q ? 1 : !etir && n.etir ? 7 : mat || surMus(x) ? 5 : 6) : exMemesMots(words, n.nom) ? 1
      : !etir && n.etir ? 7 : base && memeBase(x) ? 2 : fam && x.fam === fam ? (exTousDans(words, n.nom) || n.tous.some(a => exTousDans(words, a)) ? 3 : 3.5) : n.alias.has(q) || exMemesMots(words, n.sans) ? 4 : exTousDans(words, n.nom) ? 5 : 6; }
  return scored;
}
// f = { q, eq, cat, lieu, mus (muscles acceptés) , tab: 'recent' | 'top' | 'all' (« Populaires »), sort: 'pop' | 'az' } ; stats = { id: { n, last } }
// noms d'exercices, de muscles et de matériel dans les autres langues : aliments/mots.json (« exo »), chargé avec la base d'aliments (alMots)
function exTraduit(words) {
  const M = typeof AL === "object" && AL.mots && AL.mots.exo; if (!M) return [];
  if (!exTraduit.l || exTraduit.m !== M) { exTraduit.m = M; exTraduit.l = Object.keys(M).map(k => [k.split(" "), M[k]]); }
  const hits = []; exTraduit.l.forEach(([t, q]) => { let s = 0; for (const w of words) { const x = exWordScore(w, t); if (!x) return; s += x; } hits.push([s * 10 - t.length, q]); });
  return [...new Set(hits.sort((a, b) => b[0] - a[0]).map(h => h[1]))].slice(0, 6);
}
function exSearch(items, f, stats) {
  const tape = exNorm(f.q).split(" ").filter(w => w && !EX_STOP.has(w)), utiles = tape.filter(w => !EX_VIDE.has(w)), words = utiles.length ? utiles : tape;
  const mus = f.mus && f.mus.length ? new Set(f.mus) : null;
  const n = x => stats[x.id]?.n || 0, kr = k => (k === "muscu" ? 0 : 1), pop = (a, b) => (exPopOf(a) - exPopOf(b)) || 0; // deux sans rang : égalité
  const alpha = (a, b) => { const p = exNorm(a.name), q = exNorm(b.name); return p < q ? -1 : p > q ? 1 : 0; };
  if (f.sort === "az" && !words.length && (f.tab === "all" || f.eq || f.cat || f.lieu || mus)) // A → Z (bouton ⇅, 09/12) : tout, filtres et muscle respectés
    return exUneLigne(items.filter(x => exFiltOk(x, f) && (!mus || x.prim.some(m => mus.has(m)))), stats).sort(exAzCmp);
  if (!words.length && !f.eq && !f.cat && !f.lieu && !mus) {
    if (f.tab === "all") return exUneLigne(items.slice(), stats).sort((a, b) => pop(a, b) || alpha(a, b)); // « Populaires » : rang du catalogue, puis les autres (alphabétique)
    const used = items.filter(x => stats[x.id]);
    return f.tab === "top" ? used.sort((a, b) => n(b) - n(a) || alpha(a, b)) : used.sort((a, b) => stats[b.id].last - stats[a.id].last);
  }
  // le nom d'une famille (« polpacci ») : toute la famille répond, même quand le mot n'est pas dans le nom
  const q = words.join(" "), famQ = words.length ? (items.find(x => x.base && exBaseDit(x, q)) || {}).fam || null : null, scored = [];
  for (const x of exUneLigne(items.filter(x => exFiltOk(x, f)), stats)) {
    if (mus && !x.prim.some(m => mus.has(m))) continue;
    const s = words.length ? exQueryScore(words, exTokens(x)) || (famQ && x.fam === famQ ? 1 : 0) : 1;
    if (s) scored.push({ x, s });
  }
  // rien trouvé : le nom est peut-être dans une autre langue (« Kniebeuge », « press banca », « supino ») → recherche avec le nom anglais
  if (!scored.length && words.length && !f.traduit) { const seen = new Set(), out = [];
    for (const e of exTraduit(words)) for (const x of exSearch(items, Object.assign({}, f, { q: e, traduit: true }), stats)) if (!seen.has(x.id)) { seen.add(x.id); out.push(x); }
    return words.length > 1 ? out : out.sort(pop); } // un seul mot = toute une famille : les plus connus d'abord
  if (words.length) return exRanger(scored, words, famQ).sort((a, b) => a.g - b.g || (a.g === 6 ? b.s - a.s : 0) || n(b.x) - n(a.x) || Number(b.x.id.startsWith("c_")) - Number(a.x.id.startsWith("c_")) || pop(a.x, b.x)
    || kr(a.x.kind) - kr(b.x.kind) || (a.x.tr || a.x.name).length - (b.x.tr || b.x.name).length || alpha(a.x, b.x)).map(o => o.x);
  return scored.sort((a, b) => n(b.x) - n(a.x) || Number(b.x.mine) - Number(a.x.mine) || pop(a.x, b.x) || Number(!!a.x.va) - Number(!!b.x.va) || kr(a.x.kind) - kr(b.x.kind) || alpha(a.x, b.x)).map(o => o.x);
}
// Exercice perso : « Ressemble à … ? » proposé d'après le nom tapé (même règle que mobile/src/data/exsearch.ts, mêmes cas)
const EX_VOC = new WeakMap();
const exVocab = items => { let v = EX_VOC.get(items); if (!v) { v = [...new Set(items.filter(x => !x.id.startsWith("c_")).flatMap(exTokens))]; EX_VOC.set(items, v); } return v; };
function exSuggest(items, name, stats) {
  const norm = exNorm(name), words = norm.split(" ").filter(w => w && !EX_STOP.has(w));
  if (norm.replace(/ /g, "").length < 3 || !words.length) return null;
  // mot d'appui = un mot du vocabulaire de nos exercices et du catalogue (pas un mot inventé ou une marque, ex. « Panatta »)
  const voc = exVocab(items), anchors = new Set(words.filter(w => w.length >= 4 && (exWordScore(w, voc) > 0 || !!EX_SYN[w])));
  let best = null, bs = 0, bn = 0;
  for (const x of items) {
    if (x.va || x.sub) continue;
    const toks = exTokens(x); let sc = 0, hit = 0, long = false;
    for (const w of words) {
      let v = exWordScore(w, toks);
      if (v < 2) for (const ph of EX_SYN[w] || []) if (ph.split(" ").every(p => toks.some(t => t.startsWith(p)))) { v = 2; break; }
      if (v) { sc += v; hit++; if (anchors.has(w)) long = true; }
    }
    if (!long || hit * 2 < words.length) continue;
    const n = stats[x.id]?.n || 0;
    if (!best || sc > bs || (sc === bs && (Number(x.mine) - Number(best.mine) || n - bn || best.name.length - x.name.length) > 0)) { best = x; bs = sc; bn = n; }
  }
  return best;
}
