// ===================== BASE D'ALIMENTS (lot L2 Nutrition, 18/12) =====================
// Tables officielles fabriquées au lot L1 (dev/tools/aliments.py) : dev/aliments/fr.json (Anses, Table Ciqual 2025),
// us.json (USDA FoodData Central), gb.json (CoFID, Royaume-Uni), de.json (BLS, Allemagne) et mots.json (mots de 6 langues → mots français, 27/12). Seul le pays choisi est chargé, une fois,
// puis gardé sur l'appareil (IndexedDB, comme les photos des plats) : la recherche marche hors ligne.
// Tant que la base n'est pas là (1er lancement sans réseau, app hors http), les 86 aliments de data.js servent de secours.
// Rien ne se perd : les lignes déjà notées gardent leurs valeurs (rien n'est recalculé), « Mes aliments », favoris, récents
// et produits scannés ne changent pas ; la base n'est jamais écrite dans Store, donc jamais envoyée dans Supabase.
const AL_VERSION = { fr: "2026-12-18", us: "2026-12-28", gb: "2026-12-27", de: "2026-12-27" }; // = « fabrique » de chaque fichier de dev/aliments/ (vérifié par dev/tools/test_aliments.py)
const AL_MOTS_V = "2026-12-30c"; // à changer quand mots.json change : il est alors repris une fois
const AL = { key: null, state: "idle", foods: null, hay: null, byName: null, es: null, pays: null, n: 0, p: null, mem: {} };
// les 86 anciens aliments (data.js) → leur fiche Ciqual (dev/tools/aliments_corresp.json) : « b6 » ↔ « ciq:6200 ».
// L'ancien nom reste un mot de recherche de la nouvelle fiche, et sa portion type (œuf = 60 g…) la suit.
// Sans fiche (gardés tels quels partout) : b41 queso fresco de Burgos, b42 whey, b43 créatine.
const AL_ANCIENS = "0:36018,1:36017,2:36004,3:36306,4:6250,5:6254,6:6200,7:28203,8:28900,9:28845,10:30315,11:26039,12:26180,13:26036,14:26034,15:22000,16:22001,17:9100,18:9104,19:9125,20:9810,21:9811,22:4003,23:4102,24:4032,25:32140,26:7001,27:7110,28:7200,29:7815,30:20360,31:20507,32:20503,33:9341,34:19033,35:19016,36:19593,37:19724,38:19644,39:19590,40:12115,44:16400,45:17270,46:15202,47:15000,48:15005,49:13005,50:13039,51:13034,52:13014,53:13021,54:13028,55:13004,56:20351,57:20059,58:20061,59:20385,60:20019,61:20009,62:20020,63:20041,64:20034,65:25604,66:20056,67:25018,68:25967,69:25903,70:20262,71:11207,72:25621,73:25404,74:25413,75:25428,76:22510,77:7603,78:31074,79:18018,80:5001,81:2070,82:31008,83:30999,84:32005,85:24015";
// Noms corrigés : { "ancien nom": "numéro de la fiche" }. Un nom déjà en ligne ne change jamais sans être noté ici (vérifié par
// dev/tools/test_aliments.py) : les lignes d'avant, le frigo et les recettes retrouvent alors toujours leur fiche.
const AL_RENOMMES = { "Sauce": "usda:174531" };
const AL_PAYS = [["FR", "France"], ["ES", "Espagne"], ["GB", "Royaume-Uni"], ["DE", "Allemagne"], ["US", "États-Unis"]];
const AL_VOISINS = { IE: "GB", AT: "DE" }; // pays sans table à lui : celle du voisin (l'Irlande et l'Autriche s'en servent aussi)
// texte de la ligne « Source : … » de la fiche (citation demandée par la licence de chaque source)
const AL_SRC_TXT = { ciq: "Anses, Table Ciqual 2025", "usda-ff": "USDA FoodData Central", "usda-sr": "USDA FoodData Central", cofid: "Public Health England, CoFID 2021", bls: "Max Rubner-Institut, BLS 4.0 (2025)", off: "Open Food Facts (licence ODbL)", perso: "Mes aliments" };
// page « Sources des données » (web et app iPhone)
const AL_SOURCES = [
  { t: "Aliments courants (France, Espagne)", l: ["Anses. 2025. Table de composition nutritionnelle des aliments Ciqual.", "Mise à jour du 03/11/2025 · Licence Ouverte 2.0 (Etalab).", "Choix des aliments, familles, état cru ou cuit et noms espagnols : faits par l'app."], url: "https://ciqual.anses.fr/" },
  { t: "Aliments courants (États-Unis)", l: ["USDA FoodData Central : Foundation Foods (29/10/2026) et SR Legacy (avril 2018).", "U.S. Department of Agriculture, Agricultural Research Service · domaine public (CC0 1.0).", "Sélection de 1 500 aliments et noms traduits en français par l'app."], url: "https://fdc.nal.usda.gov/" },
  { t: "Aliments courants (Royaume-Uni)", l: ["Public Health England. 2021. McCance and Widdowson's Composition of foods integrated dataset (CoFID).", "Contains public sector information licensed under the Open Government Licence v3.0.", "Sélection de 2 506 aliments, familles et noms français : faits par l'app."], url: "https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid" },
  { t: "Aliments courants (Allemagne)", l: ["Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, Deutsche Nährstoffdatenbank. Karlsruhe.", "DOI 10.25826/Data20251217-134202-0 · licence CC BY 4.0.", "Sélection de 4 971 aliments, valeurs arrondies, familles et noms français : faits par l'app."], url: "https://www.blsdb.de/" },
  { t: "Produits de marque (scan, recherche en ligne)", l: ["Open Food Facts, base ouverte faite par ses contributeurs.", "Licence ODbL (Open Database License). Ces produits ne sont jamais mélangés à la base ci-dessus."], url: "https://world.openfoodfacts.org/" }
];
const AL_NOTE = "Valeurs pour 100 g de partie comestible. Une valeur inconnue n'est pas comptée. Les aliments déjà notés gardent leurs valeurs.";
const alNorm = s => String(s || "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/ł/g, "l").replace(/ı/g, "i").replace(/ø/g, "o").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const alToks = s => alNorm(s).split(/[^a-z0-9%]+/).filter(Boolean);
const AL_ON = () => typeof fetch === "function" && typeof location !== "undefined" && /^https?:$/.test(location.protocol);

// ---------- pays ----------
// réglage du profil (profile.country, déjà lu par profilnut.js pour les magasins et la monnaie), sinon la région du téléphone
function alCountry() {
  const ok = x => AL_PAYS.some(p => p[0] === x), c = (Store.get("profile", {}) || {}).country; if (ok(c)) return c;
  const r = typeof pnRegion === "function" ? pnRegion() : "FR", v = AL_VOISINS[r] || r; if (ok(v) && v !== "FR") return v;
  if (r === "FR") return alLang() === "fr" || /[-_]FR\b/i.test((typeof navigator !== "undefined" && navigator.language) || "") ? "FR" : alParLangue();
  return alParLangue();
}
// ailleurs (Suisse, Canada, Inde…) : la base de la langue de l'appli
const alParLangue = () => ({ de: "DE", es: "ES", en: I18N.lang === "en-US" ? "US" : "GB" })[alLang()] || "FR";
// langue de l'appli (« fr », « en »…) : i18n.js
const alLang = () => typeof I18N === "object" && I18N.lang ? I18N.lang.split("-")[0] : "fr";
const alGuessed = () => !AL_PAYS.some(p => p[0] === (Store.get("profile", {}) || {}).country);
const alBaseOf = c => ({ US: "us", GB: "gb", DE: "de" })[c] || "fr"; // Espagne : valeurs françaises (Ciqual) + noms espagnols reconnus
function alSet(c) {
  if (!AL_PAYS.some(p => p[0] === c)) return false;
  Store.set("profile", Object.assign(clone(Store.get("profile", {}) || {}), { country: c }));
  alLoad(); return true;
}

// ---------- appareil (IndexedDB) ----------
function alDB() {
  if (AL.db) return AL.db;
  return (AL.db = new Promise((res, rej) => { if (!window.indexedDB) { rej("no idb"); return; }
    const r = indexedDB.open("muscu_aliments", 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
}
async function alGet(k) { try { const db = await alDB(); return await new Promise(res => { const q = db.transaction("a").objectStore("a").get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (e) { return null; } }
async function alPut(k, v) { try { const db = await alDB(); await new Promise(res => { const tx = db.transaction("a", "readwrite"); tx.objectStore("a").put(v, k); tx.oncomplete = res; tx.onerror = res; }); } catch (e) {} }
async function alFetch(f, v) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
  try { const r = await fetch("aliments/" + f + ".json?v=" + v); if (!r.ok) return null; return await r.json(); } catch (e) { return null; }
}
// fichier du pays : celui de l'appareil s'il est à jour ; sinon téléchargé une fois puis gardé ; ancien fichier gardé si pas de réseau
async function alFile(f, v = AL_VERSION[f]) {
  const kept = await alGet(f);
  if (kept && kept.v === v) return kept.doc;
  const fresh = await alFetch(f, v);
  if (fresh) { await alPut(f, { v, doc: fresh, at: Date.now() }); return fresh; }
  return kept ? kept.doc : null;
}

// ---------- chargement ----------
function alLoad() {
  if (!AL_ON()) { AL.state = "off"; return Promise.resolve(); }
  const c = alCountry(), b = alBaseOf(c), want = b + (c === "ES" ? "+es" : "");
  if (AL.key === want && (AL.state === "ok" || AL.state === "loading")) return AL.p;
  AL.key = want; AL.state = "loading";
  AL.p = (async () => {
    const doc = await alFile(b), motsP = alMots(), autresP = alAutres(b); if (c === "ES" || alLang() !== "fr") await motsP;
    if (AL.key !== want) return;
    if (!doc || !Array.isArray(doc.aliments)) { AL.state = "err"; return; }
    await autresP; if (AL.key !== want) return;
    alBuild(doc, c); AL.doc = doc; AL.state = "ok"; alDico();
  })().catch(() => { if (AL.key === want) AL.state = "err"; }).then(alChanged);
  return AL.p;
}
// l'appli a changé de langue : le pays deviné peut changer aussi ; sinon seuls les noms montrés sont refaits
function alLangue() { if (AL.state !== "ok") return; const c = alCountry(); if (alBaseOf(c) + (c === "ES" ? "+es" : "") !== AL.key) { alLoad(); return; } alMots().then(() => alAutres(alBaseOf(c))).then(alDico); }
// mots des autres langues : { en: { "chicken breast": ["poulet filet"] }, es: … }, un seul petit fichier pour tout le monde
async function alMots() { if (AL.mots) return; const d = await alFile("mots", AL_MOTS_V); if (d && d.mots) AL.mots = Object.assign({ exo: d.exo }, d.mots); }
// Noms officiels dans la langue de l'appli (colonnes « en » et « de » des fichiers) : le nom français reste la clé des données, l'autre
// est seulement montré. Même langue (« en » avec la base britannique) : ce nom passe avant le dictionnaire ; autre langue sans
// traduction : l'anglais, mieux compris que le français, en dernier recours.
// Les bases déjà gardées sur l'appareil servent aussi : le journal reste traduit après un changement de pays.
async function alAutres(b) { AL.autres = []; if (alLang() === "fr") return; for (const f of ["gb", "de"]) if (f !== b) { const k = await alGet(f); if (k && k.doc) AL.autres.push(k.doc); } }
function alDico() {
  if (typeof I18N !== "object") return;
  const l = alLang(), k = I18N.lang + "|" + AL.key, avant = {}, apres = {}; if (AL.dico && AL.dico.k === k) return;
  if (l !== "fr" && AL.doc) [AL.doc, ...(AL.autres || [])].forEach(d => {
    const n = d.champs.indexOf("nom"), x = d.pays === "us" ? -1 : d.champs.indexOf(l), e = d.champs.indexOf("en");
    d.aliments.forEach(r => { const f = r[n]; if (x >= 0 && r[x]) { if (!(f in avant)) avant[f] = r[x]; } else if (e >= 0 && r[e] && !(f in apres)) apres[f] = r[e]; });
  });
  AL.dico = { k, lang: I18N.lang, avant, apres }; AL.tr = null; AL.voc = null; _alFr.clear();
  if (l !== "fr" && I18N.chain.length && typeof i18nUse === "function") i18nUse();
}
function alBuild(doc, c) {
  const ix = {}; doc.champs.forEach((k, i) => ix[k] = i);
  const old = {}; if (doc.pays === "fr") AL_ANCIENS.split(",").forEach(x => { const [b, q] = x.split(":"); const f = FOODS_BASE[+b]; if (f) old["ciq:" + q] = f; });
  const micro = Object.keys(typeof MICRO_REFS === "object" ? MICRO_REFS : {}).filter(k => ix[k] != null);
  const foods = [], hay = [], byName = new Map(), byId = new Map();
  doc.aliments.forEach(r => {
    const per100 = {}; NUTR_KEYS.forEach(k => { const v = ix[k] != null ? r[ix[k]] : null; if (v != null) per100[k] = v; });
    const m = {}; micro.forEach(k => { const v = r[ix[k]]; if (v != null) m[k] = v; });
    const o = { id: r[ix.id], name: r[ix.nom], per100, unit: null, src: r[ix.src], etat: r[ix.etat] || "", fam: r[ix.famille] || "" };
    if (Object.keys(m).length) o.micro100 = m;
    const a = old[o.id]; if (a) { o.ancien = a.name; if (a.unit) o.unit = a.unit; }
    if (ix.portion != null && r[ix.portion]) o.unit = r[ix.portion]; // portion habituelle du pays (œuf, tranche de pain, verre)
    const esName = c === "ES" && ix.es != null ? r[ix.es] : null;
    const et = o.etat === "cuit" ? " cuit cuite" : o.etat === "cru" ? " cru crue" : "";
    hay.push({ t: alToks(o.name + et), a: a ? alToks(a.name) : null, e: esName ? alToks(esName) : null, u: ix.en != null && r[ix.en] ? alToks(r[ix.en]) : null, d: ix.de != null && r[ix.de] ? alToks(r[ix.de]) : null, n: alNorm(o.name), len: o.name.length });
    foods.push(o); byName.set(o.name, o); byId.set(o.id, o);
  });
  Object.keys(AL_RENOMMES).forEach(a => { const o = byId.get(AL_RENOMMES[a]); if (o && !byName.has(a)) byName.set(a, o); });
  Object.assign(AL, { foods, hay, byName, byId, pays: c, tr: null, voc: null, n: foods.length, srcName: { us: "USDA FoodData Central", gb: AL_SRC_TXT.cofid, de: AL_SRC_TXT.bls }[doc.pays] || "Anses, Table Ciqual 2025", mem: {}, byOld: null });
}
// la fiche d'un aliment : par son numéro, sinon par son nom (lignes d'avant, aliment noté avec la base d'un autre pays)
const alFiche = f => f && AL.byName ? (AL.byId && AL.byId.get(foodFid(f))) || AL.byName.get(f.name) || null : null;
// frigo (fridge.js) : l'autre nom du même aliment — fiche de la base → ancien nom de l'app, ancien nom → fiche de la base.
// Sert seulement à retrouver ce qui est rangé au frigo ; aucun nom n'est changé dans les données.
function alSameFood(name) {
  if (AL.state !== "ok" || !AL.byName || !name) return [];
  const f = AL.byName.get(name); if (f && f.ancien) return [f.ancien];
  if (!AL.byOld) { AL.byOld = new Map(); AL.foods.forEach(x => { if (x.ancien) AL.byOld.set(x.ancien.toLowerCase().trim(), x.name); }); }
  const n = AL.byOld.get(String(name).toLowerCase().trim()); return n ? [n] : [];
}
// base chargée : la recherche ouverte se met à jour (sans redessiner le champ, pour garder le clavier) ; profil nutrition redessiné
function alChanged() {
  try {
    if (typeof S === "undefined") return;
    if (S.sheet === addSheet && S.add && !S.add.sel && !S.add.items && S.add.tab === "search" && !S.add.offRes) {
      const box = $("#qres"); if (box) { _searchRes = searchFoods(S.add.q); box.innerHTML = foodList(_searchRes); const c = $("#qcount"); if (c && S.add.q) c.textContent = _searchRes.length + " résultat(s)"; }
    }
    if (S.tab === "profilnut" && !S.sheet) render();
    if (S.sheet === alSourcesSheet) renderSheet();
  } catch (e) {}
}

// ---------- recherche ----------
const AL_FAM_BASE = { viande: 1, volaille: 1, poisson: 1, oeuf: 1, feculent: 1, legume: 1, fruit: 1, laitier: 1, legumineuse: 1, pdt: 1, pain: 1, mg: 1, oleagineux: 1, fromage: 1 };
const alHit = (toks, words) => words.every(w => toks.some(x => x.startsWith(w) || (w.length > 3 && w.endsWith("s") && x.startsWith(w.slice(0, -1)))));
// mots d'autres langues : la phrase entière (« pechuga de pollo », « chicken br… ») et mot à mot (« pollo asado » → « poulet rôti »)
function alVariants(words, langs) {
  if (!AL.mots) return [];
  const qn = words.join(" "), out = [];
  langs.forEach(l => { const M = AL.mots[l]; if (!M) return; const has = w => Object.prototype.hasOwnProperty.call(M, w);
    if (has(qn)) M[qn].forEach(fr => out.push(alToks(fr)));
    if (words.length > 1 && words.some(has)) out.push([].concat(...words.map(w => has(w) ? alToks(M[w][0]) : [w])).filter(w => !AL_VIDES.has(w)));
    if (qn.length >= 3) Object.keys(M).forEach(k => { if (k !== qn && k.startsWith(qn)) M[k].forEach(fr => out.push(alToks(fr))); });
  });
  const seen = new Set(); return out.filter(v => { const s = v.join(" "); if (!v.length || seen.has(s)) return false; seen.add(s); return true; }).slice(0, 10);
}
const AL_VIDES = new Set(["de", "del", "con", "sin", "di", "da", "do", "dos", "das", "ao", "com", "of", "with", "and", "y", "e", "mit", "und", "met", "en", "la", "el", "al"]);
// nom tapé dans la langue de l'appli (« Peanut butter ») → mots français (« beurre de cacahuète ») : le frigo (catégorie, durée de
// conservation) et les allergies lisent des mots français. Les données de la personne ne changent pas. En français : le nom tel quel.
const _alFr = new Map();
// nom montré dans la langue de l'appli → nom français de la fiche (« Pargo, cocinado » → « Vivaneau, cuit »), refait quand la langue change (28/12)
function alInverse(name) {
  if (typeof I18N !== "object" || !I18N.chain.length || !AL.foods) return null;
  const k = I18N.lang + "|" + AL.key + "|" + Object.keys(I18N.loaded).join(); if (!AL.inv || AL.inv.k !== k) { const m = new Map(); AL.foods.forEach(f => { const n = alNom(f.name).toLowerCase(); if (n !== f.name && !m.has(n)) m.set(n, f.name); }); AL.inv = { k, m }; }
  return AL.inv.m.get(String(name).trim().toLowerCase()) || null;
}
function alFr(name) {
  if (!name || !AL.mots || !alMain().length || (AL.byName && AL.byName.has(name))) return name || "";
  return alInverse(name) || alFrMots(name); // nom exact d'une fiche traduite : son nom français ; sinon mot à mot
}
// lecture mot à mot seule : les allergies l'ajoutent toujours au nom exact, qui peut perdre un mot (« Fish sauce » → « Sauce », 28/12)
function alFrMots(name, tout) { // tout : lit aussi le début des mots allemands collés (« Garnelensalat » : crevette ET salade), pour les allergies
  if (!name || !AL.mots || !alMain().length || (AL.byName && AL.byName.has(name))) return name || "";
  const k = I18N.lang + AL.pays + (tout ? "+|" : "|") + name; if (_alFr.has(k)) return _alFr.get(k);
  const w = alToks(name), out = [], lgs = alLgs(); let vu = false;
  for (let i = 0; i < w.length;) { let n = Math.min(4, w.length - i), t = null; for (; n > 0; n--) { const L = alMot(w.slice(i, i + n).join(" "), lgs); t = L && L[0]; if (tout && n === 1) { const d = alDebut(w[i], lgs); if (d) t = d + (t ? " " + t : ""); } if (t) break; } if (t) { vu = true; out.push(t); i += n; } else out.push(w[i++]); }
  const r = vu ? out.join(" ") : name; if (_alFr.size > 3000) _alFr.clear(); _alFr.set(k, r); return r;
}
const alLgs = () => [...new Set([...alMain(), ...(I18N.chain.length ? ["en"] : [])])]; // une base pas encore traduite montre ses noms anglais : ils se lisent en dernier (28/12)
const alA = (M, x) => Object.prototype.hasOwnProperty.call(M, x);
const alFormes = (l, s) => [s, s.replace(/ies$/, "y"), s.replace(/(o|sh|ch)es$/, "$1"), s.replace(/([nrld])es$/, "$1"), s.replace(/ces$/, "z"), s.replace(/s$/, ""), s + "s"].concat(l === "de" ? [s.replace(/e$/, ""), s.replace(/n$/, ""), s.replace(/en$/, "")] : l === "it" ? [s.replace(/h?i$/, "o"), s.replace(/h?e$/, "a"), s.replace(/i$/, "e"), s.replace(/i$/, "io")] : l === "pt" ? [s.replace(/(o|a)es$/, "ao"), s.replace(/([aeou])is$/, "$1l"), s.replace(/is$/, "il"), s.replace(/ns$/, "m")] : []); // camarões, pães → ão ; pastéis → pastel ; atuns → atum
// un mot (ou une expression) étranger → ses mots français, ou null ; mots allemands collés : « Erdbeerjoghurt » se lit par sa fin (28/12)
function alMot(s, lgs) {
  for (const l of lgs) { const M = AL.mots[l] || {}; for (const x of alFormes(l, s)) if (alA(M, x)) return M[x];
    if (l === "de" && s.length > 7 && !s.includes(" ")) for (let i = 3; i <= s.length - 4; i++) for (const x of [s.slice(i), s.slice(i).replace(/e?n$/, "")]) if (x.length > 3 && alA(M, x)) return M[x]; }
  return null;
}
function alDebut(s, lgs) { // début le plus long d'un mot allemand collé ; rien si le mot entier est dans la liste (« Buchweizen »)
  const M = lgs.includes("de") && AL.mots.de; if (!M || s.length < 8 || alFormes("de", s).some(x => alA(M, x))) return null;
  for (let i = s.length - 3; i > 3; i--) for (const x of [s.slice(0, i), s.slice(0, i).replace(/e?[ns]$/, "")]) if (x.length > 3 && alA(M, x)) return M[x][0];
  return null;
}
// langues lues à chaque recherche : celle de l'appli et celle du pays des aliments. Les autres : seulement si rien n'est trouvé.
const AL_LANGS = ["en", "es", "pt", "de", "it", "nl"];
const AL_LG_PAYS = { ES: "es", DE: "de", GB: "en" };
const alMain = () => AL_LANGS.filter(l => l === alLang() || l === AL_LG_PAYS[AL.pays]);
// nom affiché dans la langue de l'appli (contenu traduit, i18n.js), le nom français restant celui des données
function alNom(name) { if (typeof I18N !== "object" || !I18N.chain.length) return name; for (const d of I18N.chain) if (Object.prototype.hasOwnProperty.call(d, name)) return d[name]; return name; }
function alTrToks() { // mots des noms traduits, refaits quand la langue change ou que ses textes arrivent
  if (typeof I18N !== "object" || !I18N.chain.length) return null;
  const k = I18N.lang + "|" + Object.keys(I18N.loaded).join();
  if (!AL.tr || AL.tr.k !== k) AL.tr = { k, t: AL.foods.map(f => { const n = alNom(f.name); return n !== f.name ? alToks(n + (f.etat === "cuit" ? " cooked" : f.etat === "cru" ? " raw" : "")) : null; }) };
  return AL.tr.t;
}
// fautes de frappe (27/12), seulement quand rien n'est trouvé : chaque mot inconnu devient le mot connu le plus proche
// (1 lettre dès 4, 2 dès 8, 1re lettre bonne : mêmes règles que les exercices, exsearch.js)
function alCorrige(words) {
  if (typeof exDL !== "function") return null;
  const tr = alTrToks(), key = (AL.tr ? AL.tr.k : "") + (AL.mots ? "+m" : "");
  if (!AL.voc || AL.voc.k !== key) { const v = new Set(); const add = t => t && t.forEach(x => { if (x.length > 3) v.add(x); });
    AL.hay.forEach((h, i) => { add(h.t); add(h.a); add(h.e); add(h.u); add(h.d); add(tr && tr[i]); });
    if (AL.mots) AL_LANGS.forEach(l => Object.keys(AL.mots[l] || {}).forEach(k => add(k.split(" "))));
    AL.voc = { k: key, l: [...v] }; }
  let fix = false;
  const out = words.map(w => { if (w.length < 4 || AL.voc.l.some(x => x.startsWith(w) || (w.endsWith("s") && x.startsWith(w.slice(0, -1))))) return w;
    const tol = w.length >= 8 ? 2 : 1; let best = null, bd = tol + 1;
    AL.voc.l.forEach(x => { if (x[0] !== w[0] || Math.abs(x.length - w.length) > tol + 1) return; const d = exDL(w, x.length > w.length + tol ? x.slice(0, w.length) : x); if (d < bd) { bd = d; best = x; } });
    if (best) { fix = true; return best; } return w; });
  return fix ? out : null;
}
// note d'un nom trouvé : le nom commence par la recherche (+40), son 1er mot aussi (+30, +10 si mot entier : « lait » avant « laitue ») ; bonus selon le chemin
const alRank = (toks, ws, bonus) => (toks.join(" ").startsWith(ws.join(" ")) ? 40 : 0) + (toks[0] && toks[0].startsWith(ws[0]) ? 30 : 0) + (toks[0] === ws[0] ? 10 : 0) + bonus;
function alSearchBase(words, max) {
  let r = alSearchIn(words, alMain(), max);
  if (!r.length) r = alSearchIn(words, AL_LANGS, max); // mot d'une autre langue (« chicken » dans l'appli en français)
  if (!r.length) { const fix = alCorrige(words); if (fix) { r = alSearchIn(fix, alMain(), max); if (!r.length) r = alSearchIn(fix, AL_LANGS, max); } }
  return r;
}
const alSing = s => s.replace(/oes$/, "o").replace(/s$/, ""); // « Apples, raw » vaut « apple »
const alMeme = (a, w) => a === w || a.slice(0, 2) === w.slice(0, 2) && (alSing(a) === alSing(w) || alFormes(alLang(), a).includes(w) || (w.length > 3 && a.length === w.length + 1 && a.startsWith(w))); // même mot, au pluriel ou non (« Bratkartoffeln », « Mele »)
// Points d'une traduction exacte : 35 ; 5 si le nom montré est dans la langue de l'appli et ne contient pas le mot (« semi » : pas les germes d'abord).
const alPtsTrad = (f, w) => { const n = alNom(f.name); return n === f.name || (AL.dico && AL.dico.apres[f.name] === n) || alToks(n).join(" ").includes(w) ? 35 : 5; };
// Nom montré qui commence par le mot cherché, en mot entier : devant toute traduction (« focaccia » : la focaccia, pas le pain) ; « Käse-Croûtons » non.
// Un peu plus si le nom s'arrête là (« Käse (Durchschnitt) » avant « Käse im Blätterteig »).
const alTete = (n, w) => { const m = /^([^\s,\/(]+)(\s*(?:[,(].*)?$)?/.exec(n), x = m ? alToks(m[1]) : []; return x.length === 1 && alMeme(x[0], w) ? (m[2] !== undefined ? 65 : 60) : 0; };
function alSearchIn(words, langs, max) {
  const vars = alVariants(words, langs), own = alLang() !== "en" && AL.mots && AL.mots[alLang()], sur = new Set(own && alA(own, words.join(" ")) ? own[words.join(" ")].map(x => alToks(x).join(" ")) : []), H = AL.hay, tr = alTrToks(), en = langs.includes("en"), de = langs.includes("de"), nat = AL.pays === "GB" ? 20 : 5, out = [];
  AL.foods.forEach((f, i) => {
    const h = H[i]; let best = null;
    const tryHit = (toks, ws, bonus) => { if (toks && alHit(toks, ws)) { const r = alRank(toks, ws, bonus); if (best === null || r > best) best = r; } };
    tryHit(h.t, words, tr && !tr[i] && h.t[0] && alMeme(h.t[0], words[0]) ? alTete(f.name, words[0]) : 0); tryHit(h.a, words, 25); tryHit(h.e, words, 20); // nom, ancien nom de l'app, nom espagnol
    if (tr) tryHit(tr[i], words, tr[i] && tr[i][0] && alMeme(tr[i][0], words[0]) ? alTete(alNom(f.name), words[0]) || 45 : 30); if (en) tryHit(h.u, words, nat); if (de) tryHit(h.d, words, 20); // nom affiché dans la langue de l'appli, nom officiel du pays
    vars.forEach(v => { tryHit(h.t, v, sur.has(v.join(" ")) && h.t[0] && alSing(h.t[0]) === alSing(v[0]) ? alPtsTrad(f, words[0]) : 0); tryHit(h.a, v, 25); }); // mots traduits ; le mot exact de la langue de l'appli passe avant un nom étranger qui lui ressemble (« pollo » : poulet, pas « Pollock », 28/12), en mot entier seulement (« lait », pas « laitue »)
    if (best === null) return;
    let s = best;
    if (AL_FAM_BASE[f.fam]) s += 15; else if (f.fam === "bebe") s -= 40;
    s -= h.len / 8;
    out.push([s, f]);
  });
  return out.sort((a, b) => b[0] - a[0]).slice(0, max).map(x => x[1]);
}
const alOldIds = () => { if (!AL.oldSet) { AL.oldSet = new Set(AL_ANCIENS.split(",").map(x => "b" + x.split(":")[0])); } return AL.oldSet; };
// aliments de secours encore utiles une fois la base là : ceux sans fiche (whey, créatine, queso fresco de Burgos)
const alKeep = () => FOODS_BASE.filter(f => !alOldIds().has(f.id));
(function () {
  const sf0 = searchFoods, af0 = allFoods;
  searchFoods = function (q) {
    if (AL.state !== "ok" || !AL.foods) return sf0.apply(this, arguments);
    const words = alToks(q), recents = recentFoods();
    if (!words.length) return recents.slice(0, 15);
    const seen = new Map(), res = [], push = f => { if (!foodSeen(seen, f)) res.push(f); };
    const mineHit = f => alHit(alToks(f.name + " " + (alNom(f.name) !== f.name ? alNom(f.name) : "") + " " + (f.brand || "") + " " + (f.barcode || "")), words);
    recents.filter(mineHit).forEach(push);
    [...Object.values(myFoods()), ...alKeep()].filter(mineHit).forEach(push);
    alSearchBase(words, 60).forEach(push);
    return res.slice(0, 50);
  };
  // autres domaines (frigo, recettes) : les anciens aliments d'abord (mêmes noms qu'avant), puis la base
  allFoods = function () { return AL.state === "ok" && AL.foods ? [...af0.apply(this, arguments), ...AL.foods] : af0.apply(this, arguments); };
})();

// ---------- fiche : pastille CRU / CUIT et source ----------
function alInfo(f) {
  if (!f || !f.name) return { etat: "", source: null };
  let etat = f.etat, src = f.osrc || f.src;
  const b = (etat == null || !AL_SRC_TXT[src]) ? alFiche(f) : null;
  if (b && (f.src === "récent" || f.src === b.src)) { if (etat == null) etat = b.etat; if (!AL_SRC_TXT[src]) src = b.src; }
  if (etat == null) etat = /\(cuite?s?\)/i.test(f.name) ? "cuit" : /\(crue?s?\)/i.test(f.name) ? "cru" : "";
  return { etat: etat === "cru" || etat === "cuit" ? etat : "", source: AL_SRC_TXT[src] || null };
}
const alPill = f => { const e = alInfo(f).etat; return e ? ` <span class="alpill ${e}">${e === "cru" ? "CRU" : "CUIT"}</span>` : ""; };
function alSourceLine(f) { const s = alInfo(f).source; return s ? `<div class="xs mut alsrc">Source : ${esc(s)}</div>` : ""; }

// ---------- profil : pays des aliments, sources des données ----------
function alLine() {
  const c = alCountry(), n = AL.state === "ok" ? AL.n : 0;
  if (AL.state === "ok") return `${n.toLocaleString("fr-FR")} aliments · ${AL.srcName}${c === "ES" ? " · noms espagnols reconnus" : ""} · gardée sur ton appareil`;
  if (AL.state === "loading") return "Chargement de la base d'aliments…";
  if (AL.state === "off") return "Base complète disponible dans l'app en ligne.";
  return "Base pas encore chargée : elle arrive dès que tu as internet (en attendant, 86 aliments courants).";
}
function alState() {
  return { pays: alCountry(), devine: alGuessed(), etat: AL.state, n: AL.state === "ok" ? AL.n : 0, ligne: alLine(), choix: AL_PAYS.map(x => x.slice()),
    sources: AL_SOURCES.map(s => ({ t: s.t, l: s.l.slice(), url: s.url })), note: AL_NOTE };
}
function alProfileCard() {
  const c = alCountry();
  return `<div class="card alcard"><h2>Pays des aliments</h2><div class="chips" role="radiogroup" aria-label="Pays des aliments">${AL_PAYS.map(([id, l]) => `<button class="chip ${c === id ? "on" : ""}" role="radio" aria-checked="${c === id}" data-act="alPays" data-v="${esc(id)}">${l}</button>`).join("")}</div>
    <p class="xs mut" style="margin:8px 0 0">${esc(alLine())}${alGuessed() ? " · deviné d'après ton téléphone" : ""}</p>
    <button class="ghost small" style="margin-top:6px;padding-left:0" data-act="alSources">Sources des données ›</button></div>`;
}
function alSourcesSheet() {
  return `<div class="row between"><h2>Sources des données</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    ${AL_SOURCES.map(s => `<div class="card"><b>${esc(s.t)}</b>${s.l.map(x => `<p class="xs" style="margin:4px 0 0">${esc(x)}</p>`).join("")}<p class="xs mut" style="margin:4px 0 0">${esc(s.url)}</p></div>`).join("")}
    <p class="xs mut">${esc(AL_NOTE)} La base est gardée sur ton appareil et marche sans réseau ; elle n'est jamais envoyée dans ton compte.</p>`;
}
Object.assign(ACT, {
  alPays: el => { alSet(el.dataset.v); render(); },
  alSources: () => openSheet(alSourcesSheet)
});
// 1er chargement après le 1er dessin (la page d'entrée ne bouge pas), puis à chaque changement du pays (profil synchronisé)
if (typeof Store !== "undefined" && Store.on) Store.on(() => { if (AL.key && AL.state !== "off") { const c = alCountry(); if (alBaseOf(c) + (c === "ES" ? "+es" : "") !== AL.key) alLoad(); } });
// (appli dans une autre langue : tout de suite, pour que les noms du journal ne passent pas par le français)
if (alLang() === "fr") setTimeout(alLoad, 900); else setTimeout(alLoad, 0);
