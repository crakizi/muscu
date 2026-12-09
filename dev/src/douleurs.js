// ===================== DOULEURS ET ARTICULATIONS (09/12/2026, cahier 2026-12-09-remplacer-conseille-douleurs-design.md § 4) =====================
// Donnée de santé : un document à part, « pains », du Store (hors ligne d'abord, synchro du compte comme le reste, règle RLS
// « chacun ses données ») ; jamais partagé avec les amis ; rien n'est enregistré sans l'accord (doc.ok = date de l'accord).
// Une douleur : { zone, level 1 légère · 2 moyenne · 3 forte, since "AAAA-MM-JJ", source questionnaire | profil | seance, lastAsk, txt (Autre) }.
// « Je n'ai plus mal » la retire : pas d'historique (choix de Vuthy, 09/12).
const PAIN_ZONES = [
  { k: "cou", pill: "Cou", one: "cou", le: "le cou", ton: "ton cou", f: 0, a: "n" },
  { k: "epaule", pill: "Épaules", one: "épaule", le: "l'épaule", ton: "ton épaule", f: 1, a: "e" },
  { k: "coude", pill: "Coudes", one: "coude", le: "le coude", ton: "ton coude", f: 0, a: "c" },
  { k: "poignet", pill: "Poignets", one: "poignet", le: "le poignet", ton: "ton poignet", f: 0, a: "p" },
  { k: "haut_dos", pill: "Haut du dos", one: "haut du dos", le: "le haut du dos", ton: "ton haut du dos", f: 0, a: "h" },
  { k: "bas_dos", pill: "Bas du dos", one: "bas du dos", le: "le bas du dos", ton: "ton bas du dos", f: 0, a: "b" },
  { k: "hanche", pill: "Hanches", one: "hanche", le: "la hanche", ton: "ta hanche", f: 1, a: "a" },
  { k: "genou", pill: "Genoux", one: "genou", le: "le genou", ton: "ton genou", f: 0, a: "g" },
  { k: "cheville", pill: "Chevilles", one: "cheville", le: "la cheville", ton: "ta cheville", f: 1, a: "k" },
  { k: "autre", pill: "Autre…", one: "autre", le: "", ton: "ta douleur", f: 1, a: null },
];
const PAIN_LEVELS = { 1: "légère", 2: "moyenne", 3: "forte" };
const ART_KEYS = Object.fromEntries(PAIN_ZONES.filter(z => z.a).map(z => [z.a, z.k])); // lettre de la charge → zone
const painZone = k => PAIN_ZONES.find(z => z.k === k) || PAIN_ZONES[PAIN_ZONES.length - 1];
// nom d'une douleur pour les phrases : « épaule », ou le texte libre d'« Autre »
const painName = p => (p.zone === "autre" ? (p.txt || "autre douleur") : painZone(p.zone).one);
const painCap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// ---------- charge des articulations d'un exercice (catalogue, 13e colonne de EX_FICHE, après le nom : "e3c2p1", de 0 à 3) ----------
const ART_COL = 12;
function artParse(s) {
  const out = {}; if (typeof s !== "string") return out;
  s.replace(/([a-z])([0-3])/g, (m, a, n) => { if (ART_KEYS[a] && +n > 0) out[ART_KEYS[a]] = +n; return m; });
  return out;
}
// exercice perso : la charge de l'exercice « comme » ; variante sans fiche : celle de l'exercice d'origine ; sinon rien (jamais ⚠)
function artOf(exId, depth) {
  const F = (typeof window !== "undefined" && window.EX_FICHE) || {}, row = F[exId];
  if (row && typeof row[ART_COL] === "string") return artParse(row[ART_COL]);
  if ((depth || 0) > 4) return {};
  const cx = typeof customEx === "function" ? customEx()[exId] : null; if (cx && cx.like) return artOf(cx.like, (depth || 0) + 1);
  const x = typeof EX !== "undefined" ? EX[exId] : null; if (x && x.parent) return artOf(x.parent, (depth || 0) + 1);
  return {};
}

// ---------- les douleurs de l'utilisateur ----------
function painsDoc() { const d = (typeof Store !== "undefined" && Store.get("pains", null)) || {}; return { ok: d.ok || null, list: Array.isArray(d.list) ? d.list.map(p => Object.assign({}, p)) : [] }; }
function painsSave(doc) { Store.set("pains", { ok: doc.ok || null, list: doc.list }); }
const pains = () => painsDoc().list;
const painsAgreed = () => !!painsDoc().ok;
function painAgree() { const d = painsDoc(); if (!d.ok) { d.ok = Date.now(); painsSave(d); } return true; }
// ajoute une douleur (intensité moyenne par défaut) ; déjà là : rien ne change ; sans accord : rien n'est enregistré (null)
function painAdd(zone, level, source, txt) {
  const d = painsDoc(); if (!d.ok || !PAIN_ZONES.some(z => z.k === zone)) return null;
  const old = d.list.find(p => p.zone === zone); if (old && zone !== "autre") return old;
  const p = { zone, level: [1, 2, 3].includes(+level) ? +level : 2, since: todayKey(), source: source || "profil", lastAsk: null };
  if (zone === "autre") { p.txt = String(txt || "").trim().slice(0, 40) || "autre douleur"; d.list = d.list.filter(q => q.zone !== "autre"); }
  d.list.push(p); painsSave(d); return p;
}
function painSet(zone, level) { const d = painsDoc(), p = d.list.find(q => q.zone === zone); if (!p || ![1, 2, 3].includes(+level)) return null; p.level = +level; painsSave(d); return p; }
// « Je n'ai plus mal » : retirée ; renvoie la douleur pour « Annuler »
function painRemove(zone) { const d = painsDoc(), p = d.list.find(q => q.zone === zone); if (!p) return null; d.list = d.list.filter(q => q !== p); painsSave(d); return p; }
function painRestore(p) { const d = painsDoc(); if (!p || !d.ok || d.list.some(q => q.zone === p.zone)) return false; d.list.push(Object.assign({}, p)); painsSave(d); return true; }

// ---------- exercice « à risque » (cahier § 4.2) : légère → charge 3 ; moyenne → 2 ou plus ; forte → 1 ou plus ----------
const riskLimit = level => ({ 1: 3, 2: 2, 3: 1 })[level] || 2;
// zones douloureuses que cet exercice charge au-dessus du seuil, la plus chargée d'abord
function riskZones(art, list) {
  const L = (list || []).filter(p => p.zone !== "autre" && (art[p.zone] || 0) >= riskLimit(p.level));
  return [...new Set(L.sort((a, b) => (art[b.zone] || 0) - (art[a.zone] || 0)).map(p => p.zone))];
}
const exRisk = (exId, list) => riskZones(artOf(exId), list || pains())[0] || null;

// ---------- le suivi « ça va mieux ? » (cahier § 4.8) : 14 jours après lastAsk (ou since), la plus ancienne d'abord ----------
const painDays = (from, to) => Math.round((new Date(to + "T12:00:00") - new Date(from + "T12:00:00")) / 86400000);
function painFollowUp(today) {
  const t = today || todayKey();
  return pains().filter(p => painDays(p.lastAsk || p.since, t) >= 14).sort((a, b) => (a.since < b.since ? -1 : a.since > b.since ? 1 : 0))[0] || null;
}
function painAskLater(zone) { const d = painsDoc(), p = d.list.find(q => q.zone === zone); if (!p) return null; p.lastAsk = todayKey(); painsSave(d); return p; }
// « moyenne · depuis le 2 déc. »
const PAIN_MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
function painSinceTxt(p, today) {
  const t = today || todayKey(), d = p.since || t;
  const when = d === t ? "aujourd'hui" : `le ${+d.slice(8, 10)} ${PAIN_MONTHS[+d.slice(5, 7) - 1]}`;
  return `${PAIN_LEVELS[p.level] || "moyenne"} · depuis ${when}`;
}
// « déclarée il y a 2 semaines »
function painAgoTxt(p, today) {
  const n = painDays(p.since, today || todayKey()), w = Math.floor(n / 7), g = painZone(p.zone).f ? "e" : "";
  return `déclaré${g} ` + (n < 1 ? "aujourd'hui" : n < 7 ? `il y a ${n} jour${n > 1 ? "s" : ""}` : n < 60 ? `il y a ${w} semaine${w > 1 ? "s" : ""}` : `il y a ${Math.floor(n / 30)} mois`);
}

// ---------- niveau de l'utilisateur (cahier § 3, critère 5) : profil, sinon d'après le nombre de séances, sinon intermédiaire ----------
function userLevel() {
  const p = typeof profile === "function" ? profile() : {}; if ([1, 2, 3].includes(+p.level)) return +p.level;
  const n = typeof workouts === "function" ? workouts().length : 0;
  return n === 0 ? 2 : n < 20 ? 1 : n < 150 ? 2 : 3;
}
