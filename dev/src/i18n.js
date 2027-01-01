// ===================== LANGUES (17/12, cahier docs/superpowers/specs/2026-12-17-langues-design.md) =====================
// Le français reste la langue source : le code garde ses textes français, chaque langue est un dictionnaire
// « texte français → texte traduit » (dev/i18n/<langue>.json, chargé seulement par qui choisit cette langue).
// Les chiffres deviennent des repères : « Série 2 · 80 kg » → clé « Série {0} · {1} kg ».
// Jumeau iPhone : mobile/src/data/i18n.ts (mêmes cas : mobile/src/data/i18n.cases.json).
// Langues proposées, dans l'ordre voulu par Vuthy. dec : séparateur décimal (les unités kg / lb ont leur propre réglage, unites.js) ;
// th : séparateur des milliers quand ce n'est pas l'espace (1 234 → 1.234) ; wk : premier jour de la semaine (1 = lundi, 0 = dimanche) ; rtl : langue écrite de droite à gauche (arabe, plus tard).
// Ajouter une langue = une ligne ici + son fichier dev/i18n/<code>.json, rien d'autre.
// ----- noyau (recopié tel quel dans l'app iPhone par dev/tools/i18n_sync.py : mobile/src/data/i18n-core.ts) -----
const LANGS = [
  { code: "fr-FR", name: "Français", region: "France", dec: "," },
  { code: "en-US", name: "English", region: "United States", dec: ".", wk: 0 },
  { code: "en-GB", name: "English", region: "United Kingdom", dec: "." },
  { code: "es-ES", name: "Español", region: "España", dec: ",", th: "." },
  { code: "es-MX", name: "Español", region: "México", dec: "." },
  { code: "de-DE", name: "Deutsch", region: "Deutschland", dec: ",", th: "." },
  { code: "nl-NL", name: "Nederlands", region: "Nederland · België", dec: ",", th: "." },
  { code: "pt-BR", name: "Português", region: "Brasil", dec: ",", th: ".", wk: 0 },
  { code: "pt-PT", name: "Português", region: "Portugal", dec: "," },
  { code: "it-IT", name: "Italiano", region: "Italia", dec: ",", th: "." },
  { code: "pl-PL", name: "Polski", region: "Polska", dec: "," },
  { code: "sv-SE", name: "Svenska", region: "Sverige", dec: "," },
  { code: "tr-TR", name: "Türkçe", region: "Türkiye", dec: ",", th: "." }];
// Langues dont le dictionnaire est prêt (les autres apparaissent quand leur étape est livrée).
const LANGS_READY = ["fr-FR", "en-US", "en-GB", "es-ES", "es-MX", "de-DE", "it-IT", "pt-BR"];
const I18N = { lang: "fr-FR", chain: [], miss: new Map(), seen: new WeakMap(), obs: null, done: new Set(), loaded: {}, ready: null, contentReady: null }; // done : textes déjà traduits (ne pas les retraduire)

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
  `|((?:0[1-9]|[12]\\d|3[01])/(?:0[1-9]|1[0-2])/\\d{4})(?!\\d)` +                                 // 10 : date en chiffres, toujours jour/mois/année en français (06/03/2021)
  `|(\\d{1,3}(?:[  ]\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?)`, "gi");                  // 11 : nombre
const i18nMoIdx = m => { const x = m.toLowerCase().replace(".", ""); const i = FR_MO.indexOf(x); return i >= 0 ? i : FR_MO_S.indexOf(x); };
const i18nWdIdx = w => { const x = w.toLowerCase().replace(".", ""); const i = FR_WD.indexOf(x); return i >= 0 ? i : FR_WD_S.indexOf(x); };
function i18nKey(s) {
  const toks = []; const key = String(s).replace(/\s+/g, " ").trim().replace(I18N_TOK, (m, wd, wdD, wdM, wdY, d, mo, y, mo2, y2, dn, num) => {
    const tok = num !== undefined ? { num: m } : dn !== undefined ? { date: m, dn } : { date: m, wd, day: wdD || d, mo: wdM || mo || mo2, y: wdY || y || y2 };
    return "{" + (toks.push(tok) - 1) + "}"; });
  return { key, nums: toks };
}
// Date française → date écrite dans la langue (année devinée : celle où le jour de la semaine tombe juste, sinon la plus proche).
function i18nDate(tk, lang) {
  if (tk.dn) { const [j, m, a] = tk.dn.split("/"), x = new Date(+a, +m - 1, +j); if (x.getMonth() !== +m - 1) return tk.dn; /* 31/02 : pas une vraie date */ return x.toLocaleDateString(lang, { day: "2-digit", month: "2-digit", year: "numeric" }); }
  const now = new Date(), cap = /^[A-ZÀ-Ý]/.test(tk.date), long = s => s && !s.endsWith(".");
  const mo = tk.mo ? i18nMoIdx(tk.mo) : -1, wd = tk.wd ? i18nWdIdx(tk.wd) : -1, day = tk.day ? +tk.day : 1;
  let out;
  if (mo < 0 && wd >= 0) { // « lundi 15 » : seulement le nom du jour, traduit, et le numéro
    const ref = new Date(2023, 0, 1 + wd); out = ref.toLocaleDateString(lang, { weekday: long(tk.wd) ? "long" : "short" }) + " " + day;
  } else {
    let y = tk.y ? +tk.y : now.getFullYear();
    if (!tk.y) { // vieille date sans année : on remonte jusqu'à l'année où le jour tombe juste (40 ans couvrent aussi le 29 février)
      const at = yy => new Date(yy, mo, day), fit = yy => at(yy).getMonth() === mo && (wd < 0 || at(yy).getDay() === wd);
      const c = [y - 1, y, y + 1].filter(fit);
      for (let yy = y - 2; !c.length && yy > y - 40; yy--) if (fit(yy)) c.push(yy);
      if (c.length) y = c.sort((a, b) => Math.abs(at(a) - now) - Math.abs(at(b) - now))[0]; }
    const o = {}; if (tk.day) o.day = "numeric"; o.month = long(tk.mo) ? "long" : "short"; if (tk.y) o.year = "numeric"; if (wd >= 0) o.weekday = long(tk.wd) ? "long" : "short";
    out = new Date(y, mo, day).toLocaleDateString(lang, o);
  }
  return cap ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}
// Nombre écrit à la française → écrit à la façon de la langue (12,5 → 12.5 ; 1 234 → 1,234). Les heures (21:16) ne changent pas.
function i18nNum(m, dec, th) {
  if (dec === ",") return th ? m.replace(/[ \u00a0\u202f](?=\d{3})/g, th) : m;
  if (/[  ]/.test(m)) return m.replace(/[  ]/g, ",").replace(/,(\d{1,2}|\d{4,})$/, ".$1");
  return m.replace(",", ".");
}
// Date en chiffres : réécrite seulement quand la phrase de l'appli dit « du {n} » ou « le {n} » (cle : cette phrase, n : le repère). Partout ailleurs (« Leg day, 03/06/2021 »), c'est la personne qui l'a tapée : elle ne change jamais (01/01/2027).
function i18nTokVal(tk, lang, cle, n) { if (tk.raw || (tk.dn && !new RegExp("(^| )(du|le) \\{" + n + "\\}").test(cle || ""))) return tk.date; return tk.num !== undefined ? i18nNum(tk.num, langInfo(lang).dec, langInfo(lang).th) : i18nDate(tk, lang); }
// Pluriels propres à chaque langue : « {0} {0|one:set|other:sets} » ; catégories CLDR (zero, one, two, few, many, other).
function i18nPlural(n, forms, lang) {
  const o = {}; forms.split("|").forEach(f => { const i = f.indexOf(":"); if (i > 0) o[f.slice(0, i).trim()] = f.slice(i + 1); });
  let cat = "other"; try { cat = new Intl.PluralRules(lang).select(n); } catch (e) {}
  return o[cat] !== undefined ? o[cat] : (o.other !== undefined ? o.other : "");
}
const i18nNumOf = tk => tk && tk.num !== undefined ? parseFloat(tk.num.replace(/[  ]/g, "").replace(",", ".")) : NaN;
function i18nFill(tpl, toks, lang, cle) {
  return tpl.replace(/\{(\d+)\|([^{}]+)\}/g, (a, i, f) => toks[+i] === undefined ? a : i18nPlural(i18nNumOf(toks[+i]), f, lang))
    .replace(/\{(\d+)\}/g, (a, i) => toks[+i] === undefined ? a : i18nTokVal(toks[+i], lang, cle, i));
}
// Chaîne de dictionnaires : en-GB → [en-GB, en] ; es-MX → [es-MX, es, en] ; une langue sans la phrase retombe sur l'anglais.
function i18nChain(code, dicts) {
  dicts = dicts || (typeof I18N_DICTS !== "undefined" ? I18N_DICTS : {});
  if (!code || code.startsWith("fr")) return [];
  const base = code.split("-")[0], out = [];
  [code, base, "en"].forEach(k => { if (dicts[k] && !out.includes(dicts[k])) out.push(dicts[k]); });
  return out;
}
// Lignes à trous : « {s} : ouvrir la fiche » → « {s}: open details » ; {s}, {t}, {u}… jusqu'à {z} = n'importe quel texte, traduit à son tour.
const I18N_WILD = new WeakMap();
function i18nWild(d) {
  let w = I18N_WILD.get(d); if (w) return w;
  w = Object.keys(d).filter(k => /\{[s-z]\}/.test(k)).map(k => {
    const names = []; const re = "^" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{([s-z]|\d+)\\\}/g, (a, n) => { names.push(n); return /\d/.test(n) ? "(\\{\\d+\\})" : "(.+?)"; }) + "$";
    return { re: new RegExp(re), names, val: d[k], key: k, len: k.length };
  }).sort((a, b) => b.len - a.len);
  I18N_WILD.set(d, w); return w;
}
// Prix (28/12) : écrits à la française dans le code (« 1,68 € », « 1,68 $MX »), affichés à la façon de la langue (« $1.68 » au Mexique, « €1.68 » en anglais).
// Toute monnaie passe par les phrases en « € » des dictionnaires, puis reprend son vrai signe : une seule phrase à traduire pour toutes les monnaies.
let I18N_CUR = null;
function i18nCurs() {
  if (I18N_CUR) return I18N_CUR; const by = {};
  ["EUR", "USD", "GBP", "CHF", "CAD", "MXN", "AUD", "JPY", "BRL", "MAD", "DZD", "TND", "XOF", "SEK", "NOK", "DKK", "PLN"].forEach(c => {
    try { const p = new Intl.NumberFormat("fr-FR", { style: "currency", currency: c }).formatToParts(0).find(x => x.type === "currency"); if (p) by[p.value.replace(/\s+/g, " ")] = c; } catch (e) {} });
  by["€"] = "EUR";
  const alt = Object.keys(by).sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return I18N_CUR = { by, re: new RegExp("(^|[\\d(/] ?)(" + alt + ")(?![A-Za-zÀ-ÿ$])", "g") };
}
function i18nPrix(num, cur, lang) { // num : nombre déjà écrit dans la langue, ou rien (le signe seul)
  let ps; try { const o = { style: "currency", currency: cur, minimumFractionDigits: 0, maximumFractionDigits: 0 }; if (cur === "EUR" || cur === "GBP") o.currencyDisplay = "narrowSymbol"; ps = new Intl.NumberFormat(lang, o).formatToParts(1); } catch (e) { return num ? num + " " + cur : cur; }
  return num ? ps.map(x => x.type === "integer" ? num : x.value).join("") : ps.find(x => x.type === "currency").value;
}
// À cet endroit, un mot écrit par la personne (entre deux signes invisibles) : on n'y touche pas. Les endroits sont demandés dans l'ordre : on compte au fur et à mesure (un texte très long ne fige pas l'écran).
function i18nTape(s) { let p = s.indexOf("\u200c"), n = 0; return i => { while (p >= 0 && p < i) { n++; p = s.indexOf("\u200c", p + 1); } return n % 2 === 1; }; }
function i18nCurOut(s, curs, lang) {
  let i = 0; const tape = i18nTape(s), N = "\\d+(?:[.,\u00a0\u202f ]\\d+)*";
  return s.replace(new RegExp("€ ?(" + N + ")|(" + N + ")[ \u00a0\u202f]?€|€", "g"), (a, x, y, o) => tape(o) ? a : i18nPrix(x || y, curs[i++] || curs[curs.length - 1], lang));
}
// Traduit un texte affiché. Renvoie le texte tel quel s'il est inconnu (et le note dans I18N.miss pour le test des trous).
function i18nTr(s, chain, lang, depth) {
  if (!chain || !chain.length || s == null) return s;
  lang = lang || I18N.lang;
  const str = String(s); const m = str.match(/^(\s*)([\s\S]*?)(\s*)$/); const core = m[2];
  if (/^\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:,\d+)?$/.test(core)) { const f = langInfo(lang); return m[1] + i18nNum(core, f.dec, f.th) + m[3]; } // nombre seul : « 2 176 » → « 2.176 »
  if (!depth && core && !I18N.done.has(core)) { // une monnaie dans le texte
    const C = i18nCurs(), curs = [], net = core.replace(/\s+/g, " "), tape = i18nTape(net); const eu = net.replace(C.re, (a, b, c, o) => { if (tape(o)) return a; curs.push(C.by[c]); return b + "€"; });
    if (curs.length) { const r = i18nTr0(eu, chain, lang, 0), out = i18nCurOut(r === null ? eu : r, curs, lang); I18N.done.add(out); return m[1] + out + m[3]; }
  }
  if (!core || !/[A-Za-zÀ-ÿŒœ]/.test(core) || I18N.done.has(core)) return str;
  const hit0 = i18nTr0(core, chain, lang, depth); if (hit0 === null) return str;
  if (!depth) I18N.done.add(hit0);
  return m[1] + hit0 + m[3];
}
function i18nTr0(core, chain, lang, depth) {
  depth = depth || 0;
  for (const d of chain) if (Object.prototype.hasOwnProperty.call(d, core)) return d[core];
  const { key, nums } = i18nKey(core);
  for (const d of chain) if (Object.prototype.hasOwnProperty.call(d, key)) return i18nFill(d[key], nums, lang, key);
  // « 46 kcal · récent · » suivi d'une alerte dans une autre balise : le point du bord ne fait pas partie de la phrase (28/12)
  if (/^· | ·$/.test(core) && depth < 4) { const a = core.startsWith("· ") ? "· " : "", b = core.endsWith(" ·") ? " ·" : "", c = core.slice(a.length, core.length - b.length); if (c.trim()) { const r = i18nTr0(c, chain, lang, depth); return r === null ? null : a + r + b; } }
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
    const sub = {}; const colle = n => new RegExp("[a-zà-ÿ]\\{" + n + "\\}").test(w.key); // un « s » de pluriel seul, collé au mot français, ne se recopie pas (28/12)
    w.names.forEach((n, i) => { sub[n] = /\d/.test(n) ? i18nTokVal(nums[+hit[i + 1].slice(1, -1)], lang, w.key, n) : hit[i + 1] === "s" && colle(n) ? "" : i18nTr(back(hit[i + 1]), chain, lang, depth + 1); });
    return w.val.replace(/\{([s-z]|\d+)(\|[^{}]*)?\}/g, (a, n, f) => f && /\d/.test(n) ? i18nPlural(i18nNumOf(nums[+hit[w.names.indexOf(n) + 1].slice(1, -1)]), f.slice(1), lang) : (sub[n] !== undefined ? sub[n] : a));
  }
  { const l = list(true); if (l !== null) return l; }
  if (!I18N.quiet && !/^[A-ZÀ-Ý]?\{\d+\}$|^[A-ZÀ-Ý]$|^[A-Z]{2}( · [A-Z]{2})*$|^https?:\S+$/.test(key)) I18N.miss.set(key, (I18N.miss.get(key) || 0) + 1); // une initiale seule (L, M…) : voir i18nWeek ; codes de pays et adresses : rien à traduire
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

// Un mot qui a deux sens (« Jeté » à la poubelle, ou le mouvement d'haltérophilie) : tSens("Jeté", "frigo") lit la clé « Jeté [frigo] » ; en français, le mot ne change pas.
function tSens(s, sens) {
  const k = s + " [" + sens + "]", d = I18N.chain.find(x => Object.prototype.hasOwnProperty.call(x, k));
  if (!d) return s; I18N.done.add(d[k]); return d[k];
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
  if (i18nSkip(/^(INPUT|TEXTAREA)$/.test(el.tagName) && el.getAttribute("translate") !== "no" ? el.parentElement : el)) return; // l'exemple d'un champ se traduit, jamais ce que la personne y écrit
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
// Fichiers d'une langue (27/12) : i18n/<code>.json (textes de l'app) puis i18n/<code>.contenu.json (exercices, fiches, aliments).
// Rien n'est dans la page : en français, aucun octet de plus ; sinon, seulement la langue choisie, gardée hors ligne.
const I18N_CACHE = "muscu-langues-1"; // même nom que dans le service worker (build.py)
async function i18nFile(f) { // null : pas de réseau et pas de copie
  const v = typeof I18N_V !== "undefined" ? I18N_V[f] : null; if (typeof I18N_V !== "undefined" && !v) return {}; // cette langue n'a pas ce fichier
  const url = "i18n/" + f + ".json" + (v ? "?v=" + v : "");
  let c = null; try { if (window.caches) c = await caches.open(I18N_CACHE); } catch (e) {}
  const read = async r => { try { return r && r.ok ? await r.json() : null; } catch (e) { return null; } };
  let d = c && v ? await read(await c.match(url).catch(() => null)) : null; if (d) return d;
  try { const r = await fetch(url); if (r.ok) { const cp = r.clone(); d = await read(r);
    if (d && c) c.keys().then(ks => Promise.all(ks.filter(k => new URL(k.url).pathname === new URL(url, location.href).pathname).map(k => c.delete(k)))).then(() => c.put(url, cp)).catch(() => {}); } } catch (e) {}
  return d || (c ? read(await c.match(url, { ignoreSearch: true }).catch(() => null)) : null); // sans réseau : la copie d'avant
}
const i18nCodes = lang => [lang, lang.split("-")[0], "en"].filter((c, i, a) => a.indexOf(c) === i && !c.startsWith("fr"));
// part : "" (textes de l'app) ou ".contenu". Renvoie faux si la langue n'a pas pu être chargée.
async function i18nLoad(lang, part) {
  const ok = await Promise.all(i18nCodes(lang).map(async c => {
    const f = c + part; if (I18N.loaded[f]) return true;
    const x = await i18nFile(f); if (!x) return false;
    if (!I18N.loaded[f]) { I18N.loaded[f] = true; const d = I18N_DICTS[c] || (I18N_DICTS[c] = {}); Object.keys(x).forEach(k => { if (!(k in d)) d[k] = x[k]; }); I18N_WILD.delete(d); }
    return true;
  }));
  return ok.every(Boolean);
}
// Traduit ce qui est déjà affiché (après un chargement, on relit tout : un texte inconnu tout à l'heure est peut-être connu maintenant).
function i18nPage() {
  I18N.seen = new WeakMap(); I18N.miss.clear();
  if (document.body) { i18nTree(document.body); i18nWeek(document.body); }
}
const i18nWait = on => { if (typeof document !== "undefined") document.documentElement.classList.toggle("i18n-wait", on); };
// textes de la langue + noms officiels des aliments du pays (aliments.js, alDico) : d'abord ceux de la même langue, en dernier l'anglais de secours
function i18nUse() {
  const c = i18nChain(I18N.lang), n = typeof AL === "object" && AL.dico && AL.dico.lang === I18N.lang ? AL.dico : null;
  I18N.chain = n && c.length ? [n.avant, ...c, n.apres] : c; i18nObserve(); i18nPage();
}
// Applique la langue courante. I18N.ready : textes de l'app prêts ; I18N.contentReady : fiches et aliments aussi.
function i18nApply() {
  const lang = I18N.lang = curLang(); I18N.chain = [];
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang.split("-")[0];
  document.documentElement.dir = langInfo(lang).rtl ? "rtl" : "ltr"; // droite à gauche (arabe, plus tard)
  try { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: "lang", lang })); } catch (e) {} // écrans natifs de l'app iPhone
  if (lang.startsWith("fr")) { I18N.ready = I18N.contentReady = Promise.resolve(true); return; }
  const same = () => I18N.lang === lang, use = i18nUse;
  // page cachée le temps de lire la langue (quelques centièmes), jamais plus d'1,5 s : pas de français qui clignote
  i18nWait(true); const stop = setTimeout(() => i18nWait(false), 1500);
  I18N.ready = i18nLoad(lang, "").then(ok => { if (same() && ok) use(); return ok; }).finally(() => { clearTimeout(stop); if (same()) i18nWait(false); });
  I18N.contentReady = I18N.ready.then(ok => ok ? i18nLoad(lang, ".contenu") : false).then(ok => { if (same() && ok) { use(); if (typeof alChanged === "function") alChanged(); } if (same() && typeof alLoad === "function" && typeof AL === "object" && AL.key) alLangue(); return ok; });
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
if (typeof document !== "undefined") { i18nApply(); if (!document.body) document.addEventListener("DOMContentLoaded", () => { if (I18N.chain.length) { i18nObserve(); i18nPage(); } }); }
