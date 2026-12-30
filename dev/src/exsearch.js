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
const EX_SYN = {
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
  if (toks.some(t => t.startsWith(w))) return 2;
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
// mots de chaque exercice (nom FR, anglais, synonymes, muscles), calculés une fois par exercice
const EX_TOK = new WeakMap();
const exTokens = x => { let t = EX_TOK.get(x); if (!t) { t = [...new Set(exNorm([x.name, x.sub || "", ...(x.en || []), ...(x.syn || []), ...(typeof exAltNames === "function" ? exAltNames(x.name) : []), ...x.prim.map(m => MUSCLES[m]?.[1] || "")].join(" ")).split(" ").filter(Boolean))]; EX_TOK.set(x, t); } return t; };
// ---------- Tri A → Z (maquette B validée par Vuthy le 09/12) : accents ignorés (É avec E, Œ = OE), ordre alphabétique français ; même règle que l'iPhone ----------
const exAzKey = s => String(s || "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const exAzCmp = (a, b) => exAzKey(a.name).localeCompare(exAzKey(b.name), "fr") || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const exAzLetter = name => { const c = exAzKey(String(name || "").trim()).charAt(0).toUpperCase(); return c >= "A" && c <= "Z" ? c : "#"; }; // « # » : chiffre ou signe
function exAzSections(list) { const out = [], at = new Map();
  for (const x of list) { const l = exAzLetter(x.name); let i = at.get(l); if (i == null) { i = out.length; at.set(l, i); out.push({ letter: l, data: [] }); } out[i].data.push(x); }
  return out; }
// f = { q, eq, cat, lieu, mus (muscles acceptés) , tab: 'recent' | 'top' | 'all' (« Populaires »), sort: 'pop' | 'az' } ; stats = { id: { n, last } }
// noms d'exercices, de muscles et de matériel dans les autres langues : aliments/mots.json (« exo »), chargé avec la base d'aliments (alMots)
function exTraduit(words) {
  const M = typeof AL === "object" && AL.mots && AL.mots.exo; if (!M) return [];
  if (!exTraduit.l || exTraduit.m !== M) { exTraduit.m = M; exTraduit.l = Object.keys(M).map(k => [k.split(" "), M[k]]); }
  const hits = []; exTraduit.l.forEach(([t, q]) => { let s = 0; for (const w of words) { const x = exWordScore(w, t); if (!x) return; s += x; } hits.push([s * 10 - t.length, q]); });
  return [...new Set(hits.sort((a, b) => b[0] - a[0]).map(h => h[1]))].slice(0, 6);
}
function exSearch(items, f, stats) {
  const words = exNorm(f.q).split(" ").filter(w => w && !EX_STOP.has(w));
  const mus = f.mus && f.mus.length ? new Set(f.mus) : null;
  const n = x => stats[x.id]?.n || 0, kr = k => (k === "muscu" ? 0 : 1), pop = (a, b) => (exPopOf(a) - exPopOf(b)) || 0; // deux sans rang : égalité
  const alpha = (a, b) => { const p = exNorm(a.name), q = exNorm(b.name); return p < q ? -1 : p > q ? 1 : 0; };
  if (f.sort === "az" && !words.length && (f.tab === "all" || f.eq || f.cat || f.lieu || mus)) // A → Z (bouton ⇅, 09/12) : tout, filtres et muscle respectés
    return items.filter(x => exFiltOk(x, f) && (!mus || x.prim.some(m => mus.has(m)))).sort(exAzCmp);
  if (!words.length && !f.eq && !f.cat && !f.lieu && !mus) {
    if (f.tab === "all") return items.slice().sort((a, b) => pop(a, b) || alpha(a, b)); // « Populaires » : rang du catalogue, puis les autres (alphabétique)
    const used = items.filter(x => stats[x.id]);
    return f.tab === "top" ? used.sort((a, b) => n(b) - n(a) || alpha(a, b)) : used.sort((a, b) => stats[b.id].last - stats[a.id].last);
  }
  const scored = [];
  for (const x of items) {
    if (!exFiltOk(x, f)) continue;
    if (mus && !x.prim.some(m => mus.has(m))) continue;
    const s = words.length ? exQueryScore(words, exTokens(x)) : 1;
    if (s) scored.push({ x, s });
  }
  // rien trouvé : le nom est peut-être dans une autre langue (« Kniebeuge », « press banca », « supino ») → recherche avec le nom anglais
  if (!scored.length && words.length && !f.traduit) { const seen = new Set(), out = [];
    for (const q of exTraduit(words)) for (const x of exSearch(items, Object.assign({}, f, { q, traduit: true }), stats)) if (!seen.has(x.id)) { seen.add(x.id); out.push(x); }
    return words.length > 1 ? out : out.sort(pop); } // un seul mot = toute une famille : les plus connus d'abord
  return scored.sort((a, b) => b.s - a.s || n(b.x) - n(a.x) || Number(b.x.mine) - Number(a.x.mine) || pop(a.x, b.x) || Number(!!a.x.sub) - Number(!!b.x.sub) || kr(a.x.kind) - kr(b.x.kind)
    || (words.length ? a.x.name.length - b.x.name.length : 0) || alpha(a.x, b.x)).map(o => o.x);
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
    if (x.sub) continue;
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
