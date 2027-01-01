// @ts-nocheck
// GÉNÉRÉ par dev/tools/i18n_sync.py depuis dev/src/i18n.js : ne pas modifier ici.
const localStorage = { getItem: (k) => (globalThis.__i18nStore || {})[k] || null };
const navigator = { get languages() { return globalThis.__i18nLangs || []; } };
const I18N_DICTS = globalThis.I18N_DICTS || (globalThis.I18N_DICTS = {});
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


export { LANGS, LANGS_READY, I18N, i18nMatch, langPref, langDetected, curLang, langInfo, FR_MO, FR_MO_S, FR_WD, I18N_MO, I18N_WD, I18N_TOK, i18nMoIdx, i18nWdIdx, i18nKey, i18nDate, i18nNum, i18nTokVal, i18nPlural, i18nNumOf, i18nFill, i18nChain, I18N_WILD, i18nWild, i18nCurs, i18nPrix, i18nTape, i18nCurOut, i18nTr, i18nTr0, t, tSens, I18N_DICTS };
