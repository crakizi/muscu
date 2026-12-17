// ===================== LANGUES (17/12, cahier docs/superpowers/specs/2026-12-17-langues-design.md) =====================
// Le français reste la langue source : le code garde ses textes français, chaque langue est un dictionnaire
// « texte français → texte traduit » (dev/i18n/<langue>.json, ajouté par build.py dans I18N_DICTS).
// Les chiffres deviennent des repères : « Série 2 · 80 kg » → clé « Série {0} · {1} kg ».
// Jumeau iPhone : mobile/src/data/i18n.ts (mêmes cas : mobile/src/data/i18n.cases.json).
// Langues proposées, dans l'ordre voulu par Vuthy. dec : séparateur décimal ; w, d : unités par défaut du pays ;
// wk : premier jour de la semaine (1 = lundi, 0 = dimanche) ; rtl : langue écrite de droite à gauche (arabe, plus tard).
// Ajouter une langue = une ligne ici + son fichier dev/i18n/<code>.json, rien d'autre.
// ----- noyau (recopié tel quel dans l'app iPhone par dev/tools/i18n_sync.py : mobile/src/data/i18n-core.ts) -----
const LANGS = [
  { code: "fr-FR", name: "Français", region: "France", dec: ",", w: "kg", d: "km" },
  { code: "en-US", name: "English", region: "United States", dec: ".", w: "lb", d: "mi", wk: 0 },
  { code: "en-GB", name: "English", region: "United Kingdom", dec: ".", w: "kg", d: "mi" },
  { code: "es-ES", name: "Español", region: "España", dec: ",", w: "kg", d: "km" },
  { code: "es-MX", name: "Español", region: "México", dec: ".", w: "kg", d: "km" },
  { code: "de-DE", name: "Deutsch", region: "Deutschland", dec: ",", w: "kg", d: "km" },
  { code: "nl-NL", name: "Nederlands", region: "Nederland · België", dec: ",", w: "kg", d: "km" },
  { code: "pt-BR", name: "Português", region: "Brasil", dec: ",", w: "kg", d: "km", wk: 0 },
  { code: "pt-PT", name: "Português", region: "Portugal", dec: ",", w: "kg", d: "km" },
  { code: "it-IT", name: "Italiano", region: "Italia", dec: ",", w: "kg", d: "km" }];
// Langues dont le dictionnaire est prêt (les autres apparaissent quand leur étape est livrée).
const LANGS_READY = ["fr-FR", "en-US", "en-GB"];
const I18N = { lang: "fr-FR", chain: [], miss: new Map(), seen: new WeakMap(), obs: null, done: new Set(), loaded: {}, contentReady: null }; // done : textes déjà traduits (ne pas les retraduire)

// Langue la plus proche parmi les langues prêtes : exacte, puis même langue (fr-BE → fr-FR, en-AU → en-GB), sinon anglais.
function i18nMatch(tags, ready) {
  ready = ready || LANGS_READY;
  const list = (tags || []).map(t => String(t || "").replace("_", "-"));
  for (const t of list) { const hit = ready.find(c => c.toLowerCase() === t.toLowerCase()); if (hit) return hit; }
  for (const t of list) {
    const base = t.split("-")[0].toLowerCase(); if (!base) continue;
    if (base === "en") { const r = t.split("-")[1]; if (r && !/^(US|PR|PH)$/i.test(r) && ready.includes("en-GB")) return "en-GB"; }
    if (base === "es" && t.split("-")[1] && t.split("-")[1].toUpperCase() !== "ES" && ready.includes("es-MX")) return "es-MX"; // Amérique latine
    const hit = ready.find(c => c.split("-")[0] === base); if (hit) return hit;
  }
  return ready.includes("en-US") ? "en-US" : ready[0];
}
function langPref() { try { return localStorage.getItem("muscu_lang") || ""; } catch (e) { return ""; } }
function langDetected() { const n = typeof navigator !== "undefined" ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) : []; return i18nMatch(n); }
function curLang() { const p = langPref(); return p && LANGS_READY.includes(p) ? p : langDetected(); }
function langInfo(code) { return LANGS.find(l => l.code === code) || LANGS[0]; }
// Unités : choix de la personne, sinon celles du pays de la langue.
// Unités déjà converties dans toute l'app : les autres sont montrées « bientôt » et l'app reste en kg / km d'ici là.
const UNITS_READY = { w: ["kg"], d: ["km"] };
function unitPref(k) {
  let v = ""; try { v = localStorage.getItem("muscu_unit_" + k) || ""; } catch (e) {}
  v = v || langInfo(curLang())[k]; return UNITS_READY[k].includes(v) ? v : UNITS_READY[k][0];
}

// ----- Clé d'un texte -----
// Espaces resserrés ; nombres et dates remplacés par des repères {0}, {1}… dans l'ordre (« 1 234 » et « 12,5 » = un seul nombre ;
// « mar. 16 déc. », « 16 déc. 2026 », « Décembre 2026 », « lundi 15 » = une seule date, réécrite à la façon de la langue).
const FR_MO = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const FR_MO_S = ["janv", "févr", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc"];
const FR_WD = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], FR_WD_S = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];
const I18N_MO = "(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|janv\\.|févr\\.|avr\\.|juil\\.|sept\\.|oct\\.|nov\\.|déc\\.)";
const I18N_WD = "(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lun\\.|mar\\.|mer\\.|jeu\\.|ven\\.|sam\\.|dim\\.)";
const I18N_TOK = new RegExp(
  `${I18N_WD} (\\d{1,2})(?:er)?(?: ${I18N_MO}(?: (\\d{4}))?)?(?![\\d:,])` +       // 1-4 : jour de la semaine + jour [+ mois [+ année]]
  `|(\\d{1,2})(?:er)? ${I18N_MO}(?: (\\d{4}))?` +                                   // 5-7 : jour + mois [+ année]
  `|${I18N_MO} (\\d{4})` +                                                           // 8-9 : mois + année
  `|(\\d{1,3}(?:[  ]\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?)`, "gi");                  // 10 : nombre
const i18nMoIdx = m => { const x = m.toLowerCase().replace(".", ""); const i = FR_MO.indexOf(x); return i >= 0 ? i : FR_MO_S.indexOf(x); };
const i18nWdIdx = w => { const x = w.toLowerCase().replace(".", ""); const i = FR_WD.indexOf(x); return i >= 0 ? i : FR_WD_S.indexOf(x); };
function i18nKey(s) {
  const toks = []; const key = String(s).replace(/\s+/g, " ").trim().replace(I18N_TOK, (m, wd, wdD, wdM, wdY, d, mo, y, mo2, y2, num) => {
    const tok = num !== undefined ? { num: m } : { date: m, wd, day: wdD || d, mo: wdM || mo || mo2, y: wdY || y || y2 };
    return "{" + (toks.push(tok) - 1) + "}"; });
  return { key, nums: toks };
}
// Date française → date écrite dans la langue (année devinée : celle où le jour de la semaine tombe juste, sinon la plus proche).
function i18nDate(tk, lang) {
  const now = new Date(), cap = /^[A-ZÀ-Ý]/.test(tk.date), long = s => s && !s.endsWith(".");
  const mo = tk.mo ? i18nMoIdx(tk.mo) : -1, wd = tk.wd ? i18nWdIdx(tk.wd) : -1, day = tk.day ? +tk.day : 1;
  let out;
  if (mo < 0 && wd >= 0) { // « lundi 15 » : seulement le nom du jour, traduit, et le numéro
    const ref = new Date(2023, 0, 1 + wd); out = ref.toLocaleDateString(lang, { weekday: long(tk.wd) ? "long" : "short" }) + " " + day;
  } else {
    let y = tk.y ? +tk.y : now.getFullYear();
    if (!tk.y) { const c = [y - 1, y, y + 1].map(yy => new Date(yy, mo, day));
      const ok = wd >= 0 ? c.filter(x => x.getDay() === wd) : c; const pool = ok.length ? ok : c;
      y = pool.sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0].getFullYear(); }
    const o = {}; if (tk.day) o.day = "numeric"; o.month = long(tk.mo) ? "long" : "short"; if (tk.y) o.year = "numeric"; if (wd >= 0) o.weekday = long(tk.wd) ? "long" : "short";
    out = new Date(y, mo, day).toLocaleDateString(lang, o);
  }
  return cap ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}
// Nombre écrit à la française → écrit à la façon de la langue (12,5 → 12.5 ; 1 234 → 1,234). Les heures (21:16) ne changent pas.
function i18nNum(m, dec) {
  if (dec === ",") return m;
  if (/[  ]/.test(m)) return m.replace(/[  ]/g, ",").replace(/,(\d{1,2}|\d{4,})$/, ".$1");
  return m.replace(",", ".");
}
function i18nTokVal(tk, lang) { if (tk.raw) return tk.date; return tk.num !== undefined ? i18nNum(tk.num, langInfo(lang).dec) : i18nDate(tk, lang); }
// Pluriels propres à chaque langue : « {0} {0|one:set|other:sets} » ; catégories CLDR (zero, one, two, few, many, other).
function i18nPlural(n, forms, lang) {
  const o = {}; forms.split("|").forEach(f => { const i = f.indexOf(":"); if (i > 0) o[f.slice(0, i).trim()] = f.slice(i + 1); });
  let cat = "other"; try { cat = new Intl.PluralRules(lang).select(n); } catch (e) {}
  return o[cat] !== undefined ? o[cat] : (o.other !== undefined ? o.other : "");
}
const i18nNumOf = tk => tk && tk.num !== undefined ? parseFloat(tk.num.replace(/[  ]/g, "").replace(",", ".")) : NaN;
function i18nFill(tpl, toks, lang) {
  return tpl.replace(/\{(\d+)\|([^{}]+)\}/g, (a, i, f) => toks[+i] === undefined ? a : i18nPlural(i18nNumOf(toks[+i]), f, lang))
    .replace(/\{(\d+)\}/g, (a, i) => toks[+i] === undefined ? a : i18nTokVal(toks[+i], lang));
}
// Chaîne de dictionnaires : en-GB → [en-GB, en] ; es-MX → [es-MX, es, en] ; une langue sans la phrase retombe sur l'anglais.
function i18nChain(code, dicts) {
  dicts = dicts || (typeof I18N_DICTS !== "undefined" ? I18N_DICTS : {});
  if (!code || code.startsWith("fr")) return [];
  const base = code.split("-")[0], out = [];
  [code, base, "en"].forEach(k => { if (dicts[k] && !out.includes(dicts[k])) out.push(dicts[k]); });
  return out;
}
// Lignes à trous : « {s} : ouvrir la fiche » → « {s}: open details » ; {s} et {t} = n'importe quel texte, traduit à son tour.
const I18N_WILD = new WeakMap();
function i18nWild(d) {
  let w = I18N_WILD.get(d); if (w) return w;
  w = Object.keys(d).filter(k => /\{[st]\}/.test(k)).map(k => {
    const names = []; const re = "^" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{([st]|\d+)\\\}/g, (a, n) => { names.push(n); return /\d/.test(n) ? "(\\{\\d+\\})" : "(.+?)"; }) + "$";
    return { re: new RegExp(re), names, val: d[k], len: k.length };
  }).sort((a, b) => b.len - a.len);
  I18N_WILD.set(d, w); return w;
}
// Traduit un texte affiché. Renvoie le texte tel quel s'il est inconnu (et le note dans I18N.miss pour le test des trous).
function i18nTr(s, chain, lang, depth) {
  if (!chain || !chain.length || s == null) return s;
  lang = lang || I18N.lang;
  const str = String(s); const m = str.match(/^(\s*)([\s\S]*?)(\s*)$/); const core = m[2];
  if (!core || !/[A-Za-zÀ-ÿŒœ]/.test(core) || I18N.done.has(core)) return str;
  const hit0 = i18nTr0(core, chain, lang, depth); if (hit0 === null) return str;
  if (!depth) I18N.done.add(hit0);
  return m[1] + hit0 + m[3];
}
function i18nTr0(core, chain, lang, depth) {
  depth = depth || 0;
  for (const d of chain) if (Object.prototype.hasOwnProperty.call(d, core)) return d[core];
  const { key, nums } = i18nKey(core);
  for (const d of chain) if (Object.prototype.hasOwnProperty.call(d, key)) return i18nFill(d[key], nums, lang);
  // Liste « a · b · c » ou « a, b, c » : morceau par morceau. Dans une ligne à trous, d'abord la liste ;
  // ailleurs, seulement si aucune ligne à trous ne convient. Un morceau inconnu (aliment tapé par la personne) reste tel quel.
  const list = partial => {
    if (depth > 4) return null;
    for (const sep of [" · ", ", "]) {
      const parts = core.split(sep); if (parts.length < 2) continue;
      I18N.quiet = (I18N.quiet || 0) + 1; let tr; try { tr = parts.map(x => i18nTr0(x, chain, lang, depth + 1)); } finally { I18N.quiet--; }
      if (tr.every(x => x !== null)) return tr.join(sep);
      if (partial && tr.some(x => x !== null)) { parts.forEach((x, i) => { if (tr[i] === null) i18nTr0(x, chain, lang, depth + 1); }); return parts.map((x, i) => tr[i] === null ? x : tr[i]).join(sep); }
    }
    return null;
  };
  if (depth) { const l = list(false); if (l !== null) return l; }
  if (depth < 4) for (const d of chain) for (const w of i18nWild(d)) {
    const hit = key.match(w.re); if (!hit) continue;
    const back = x => x.replace(/\{(\d+)\}/g, (a, i) => nums[+i] ? (nums[+i].num !== undefined ? nums[+i].num : nums[+i].date) : a);
    const sub = {};
    w.names.forEach((n, i) => { sub[n] = /\d/.test(n) ? i18nTokVal(nums[+hit[i + 1].slice(1, -1)], lang) : i18nTr(back(hit[i + 1]), chain, lang, depth + 1); });
    return w.val.replace(/\{([st]|\d+)(\|[^{}]*)?\}/g, (a, n, f) => f && /\d/.test(n) ? i18nPlural(i18nNumOf(nums[+hit[w.names.indexOf(n) + 1].slice(1, -1)]), f.slice(1), lang) : (sub[n] !== undefined ? sub[n] : a));
  }
  { const l = list(true); if (l !== null) return l; }
  if (!I18N.quiet && !/^[A-ZÀ-Ý]?\{\d+\}$|^[A-ZÀ-Ý]$/.test(key)) I18N.miss.set(key, (I18N.miss.get(key) || 0) + 1); // une initiale seule (L, M…) : voir i18nWeek
  return null;
}
// Pour le code : t("Commencer"), t("Série {0}", 2). En français, renvoie le texte avec ses valeurs.
function t(s, ...vals) {
  const src = vals.length ? String(s).replace(/\{(\d+)\}/g, (a, i) => vals[+i] === undefined ? a : String(vals[+i])) : String(s);
  if (!I18N.chain.length) return src;
  const d = I18N.chain.find(x => Object.prototype.hasOwnProperty.call(x, s));
  let out;
  if (d && vals.length) out = i18nFill(d[s], vals.map(v => typeof v === "number" ? { num: String(v).replace(".", ",") } : { date: String(v), raw: true }), I18N.lang);
  else if (d) out = d[s];
  else return i18nTr(src, I18N.chain, I18N.lang);
  I18N.done.add(out); return out;
}

// ----- fin du noyau -----

// ----- Traduction de ce qui est affiché (web) -----
const I18N_SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE)$/;
const I18N_ATTRS = ["placeholder", "title", "aria-label"];
function i18nSkip(el) { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (I18N_SKIP.test(e.tagName) || e.getAttribute("translate") === "no" || e.isContentEditable) return true; } return false; }
function i18nText(node) {
  const v = node.nodeValue; if (I18N.seen.get(node) === v) return;
  if (node.parentElement && i18nSkip(node.parentElement)) return;
  const out = i18nTr(v, I18N.chain, I18N.lang);
  I18N.seen.set(node, out); if (out !== v) node.nodeValue = out;
}
function i18nAttrs(el) {
  if (i18nSkip(el)) return;
  for (const a of I18N_ATTRS) { const v = el.getAttribute(a); if (v && /[A-Za-zÀ-ÿ]/.test(v)) { const out = i18nTr(v, I18N.chain, I18N.lang); if (out !== v) el.setAttribute(a, out); } }
  if (el.tagName === "INPUT" && /^(button|submit)$/.test(el.type) && el.value) { const out = i18nTr(el.value, I18N.chain, I18N.lang); if (out !== el.value) el.value = out; }
}
function i18nTree(root) {
  if (!root) return;
  if (root.nodeType === 3) { i18nText(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  if (root.nodeType === 1) i18nAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? i18nText(n) : i18nAttrs(n);
}
// Initiales des jours (« L M M J V S D », ou « L15 M16… ») : le M de mardi et celui de mercredi ne se distinguent
// que par leur place, donc on traduit la rangée entière de 7 éléments frères.
const I18N_WK = ["L", "M", "M", "J", "V", "S", "D"];
function i18nWeek(root) {
  if (!root || !root.querySelectorAll || !I18N.chain.length) return;
  const narrow = [1, 2, 3, 4, 5, 6, 0].map(d => new Date(2023, 0, 1 + d).toLocaleDateString(I18N.lang, { weekday: "narrow" }));
  // dans un élément : le texte qui vaut l'initiale j (« M », ou « M15 »)
  const letterNode = (el, j) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const v = n.nodeValue.trim();
      if (new RegExp("^" + I18N_WK[j] + "(\\d{1,2})?$").test(v)) return n;
      if (v === "AUJ." || v === i18nTr("AUJ.", I18N.chain, I18N.lang)) return "auj"; } // aujourd'hui : « AUJ. » à la place de l'initiale
    return null; };
  const seen = new Set();
  root.querySelectorAll("*").forEach(el => {
    const p = el.parentElement; if (!p || seen.has(p)) return; seen.add(p);
    const kids = [...p.children]; if (kids.length < 7) return;
    for (let i = 0; i + 7 <= kids.length; i++) {
      const nodes = kids.slice(i, i + 7).map((k, j) => letterNode(k, j)); if (nodes.some(n => !n)) continue;
      if (nodes.every(n => n === "auj")) continue;
      nodes.forEach((n, j) => { if (n !== "auj") n.nodeValue = n.nodeValue.replace(I18N_WK[j], narrow[j]); });
      i += 6;
    }
  });
}
function i18nObserve() {
  if (I18N.obs || typeof MutationObserver === "undefined" || !document.body) return;
  I18N.obs = new MutationObserver(list => {
    if (!I18N.chain.length) return;
    const wk = new Set();
    for (const m of list) {
      if (m.type === "childList") { m.addedNodes.forEach(i18nTree); if (m.addedNodes.length && m.target.nodeType === 1) wk.add(m.target); }
      else if (m.type === "characterData") i18nText(m.target);
      else if (m.type === "attributes") i18nAttrs(m.target);
    }
    wk.forEach(i18nWeek);
  });
  I18N.obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });
}
// Applique la langue courante : dictionnaires, <html lang>, et traduit ce qui est déjà affiché.
// Contenu traduit (fiches, aliments…) : fichier à part par langue, chargé à la demande (i18n/<code>.contenu.json).
function i18nLoadContent(lang) {
  if (typeof fetch === "undefined" || typeof I18N_DICTS === "undefined") return Promise.resolve();
  const codes = [lang, lang.split("-")[0], "en"].filter((c, i, a) => a.indexOf(c) === i && !c.startsWith("fr"));
  const v = typeof BUILD_VERSION !== "undefined" ? "?v=" + BUILD_VERSION : "";
  return Promise.all(codes.map(c => (I18N.loaded[c] || (I18N.loaded[c] = fetch("i18n/" + c + ".contenu.json" + v).then(r => r.ok ? r.json() : {}).catch(() => ({}))))
    .then(extra => { if (!Object.keys(extra).length) return; const d = I18N_DICTS[c] || (I18N_DICTS[c] = {}); Object.keys(extra).forEach(k => { if (!(k in d)) d[k] = extra[k]; }); I18N_WILD.delete(d); })))
    .then(() => { if (I18N.lang !== lang) return; I18N.chain = i18nChain(lang); I18N.miss.clear(); if (typeof document !== "undefined" && document.body) { i18nTree(document.body); i18nWeek(document.body); } });
}
function i18nApply() {
  I18N.lang = curLang(); I18N.chain = i18nChain(I18N.lang);
  I18N.contentReady = I18N.chain.length ? i18nLoadContent(I18N.lang) : Promise.resolve();
  if (typeof document === "undefined") return;
  document.documentElement.lang = I18N.lang.split("-")[0];
  document.documentElement.dir = langInfo(I18N.lang).rtl ? "rtl" : "ltr"; // droite à gauche (arabe, plus tard)
  try { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: "lang", lang: I18N.lang })); } catch (e) {} // écrans natifs de l'app iPhone
  if (I18N.chain.length) { i18nObserve(); if (document.body) { i18nTree(document.body); i18nWeek(document.body); } }
}
// Formats : nombres et dates à la façon de la langue (pour le code qui veut écrire lui-même).
function fmtNum(x, dec) { return Number(x).toLocaleString(I18N.lang, { maximumFractionDigits: dec == null ? 1 : dec, minimumFractionDigits: 0 }); }
function weekStart() { const w = langInfo(I18N.lang).wk; return w === undefined ? 1 : w; } // 1 = lundi, 0 = dimanche
function fmtDate(d, opt) { return new Date(d).toLocaleDateString(I18N.lang, opt || { day: "numeric", month: "short" }); }
// Recherche d'exercices : le nom traduit et les « autres noms » de la langue (« bench », « BP »…), rangés dans le
// contenu sous la clé « § » + nom français. Vide en français (la recherche garde ses noms français et anglais).
function exAltNames(name) {
  if (!I18N.chain.length || !name) return [];
  const out = []; I18N.chain.forEach(d => { if (d[name]) out.push(d[name]); if (d["§" + name]) out.push(...d["§" + name].split(" | ")); });
  return out;
}
// Graphiques (Chart.js, dessinés dans un canvas : l'observateur ne les voit pas) : étiquettes traduites avant chaque dessin.
if (typeof Chart !== "undefined" && Chart.register) Chart.register({ id: "i18n", beforeUpdate(c) {
  if (!I18N.chain.length || !c.data) return; const tr = x => typeof x === "string" ? i18nTr(x, I18N.chain, I18N.lang) : Array.isArray(x) ? x.map(tr) : x;
  if (c.data.labels) c.data.labels = c.data.labels.map(tr);
  (c.data.datasets || []).forEach(d => { if (typeof d.label === "string") d.label = tr(d.label); });
  const sc = c.options && c.options.scales; if (sc) Object.values(sc).forEach(a => { if (a && a.title && typeof a.title.text === "string") a.title.text = tr(a.title.text); });
} });
if (typeof document !== "undefined") { i18nApply(); if (!document.body) document.addEventListener("DOMContentLoaded", i18nApply); }
