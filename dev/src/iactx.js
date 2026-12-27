// ===================== CE QUE L'IA SAIT DE LA PERSONNE (24/12/2026) =====================
// Rien n'est écrit en dur : tout vient du profil et du journal de la personne. Un champ vide n'est pas envoyé, et l'IA est prévenue de ne
// rien supposer. Jamais de prénom, d'e-mail, d'identifiant ni de position.
//  · iaCtx("cuisine") : besoins, goûts, allergies, matériel, magasins (recettes, plan de repas, fin de journée) ;
//  · iaCtx("coach")   : la même chose, plus l'entraînement (bilan de la semaine, questions au coach).
// Champs facultatifs lus dans « profile » : level (niveau, 1 à 3), trSplit (organisation des séances), trSports (autres sports) : monsport.js.
// Test : dev/testcontexte.py.

// texte tapé par la personne : une seule ligne, longueur limitée, caractères de contrôle et invisibles retirés
const iaTxt = (s, n = 200) => [...(typeof s === "string" || typeof s === "number" ? String(s) : "").slice(0, n * 20).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]|[\u{e0000}-\u{e007f}]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("");
// texte long (repas, frigo, ticket) : les lignes deviennent des points-virgules, et rien ne peut fermer le cadre """ de la question
const iaBloc = (s, n = 3000) => iaTxt((typeof s === "string" ? s : "").trim().replace(/[\r\n]+/g, " ; ").replace(/"{2,}/g, '"'), n);
const iaNum = (v, lo, hi) => { v = +v; return v >= lo && v <= hi ? v : null; };
const iaLabs = (list, ids) => (Array.isArray(ids) ? ids : []).map(id => { const x = list.find(x => (x.id || x[0]) === id); return x && (x.l || x[1]); }).filter(Boolean);

function iaPays() { try { return new Intl.DisplayNames(["fr"], { type: "region" }).of(pnRegion()) || ""; } catch (e) { return ""; } }
function iaMagasins() { const s = profile().stores; return (Array.isArray(s) ? s : []).map(x => iaTxt(x, 40)).filter(Boolean).slice(0, 8).join(", "); }
function iaMateriel() { return iaLabs(PN().kitchen, profile().kitchen).join(", ").toLowerCase(); }
// poids connu : une vraie pesée ou le poids du profil, sinon rien (jamais la moyenne utilisée dans les calculs)
function iaPoids() { return iaNum(profile().weight, 25, 400) || Store.ids("d-").some(k => Store.get(k).weight > 0) ? iaNum(r1(latestWeight()), 25, 400) : null; }
// « un homme de 80 kg », « une femme », « un adulte » : pour estimer une portion
function iaPersonne() { const p = profile(), w = iaPoids(); return (p.sex === "m" ? "un homme" : p.sex === "f" ? "une femme" : "un adulte") + (w ? ` de ${w} kg` : ""); }

// entraînement des 4 dernières semaines, lu dans l'historique
function iaSeances() {
  const L = workouts().filter(w => !w.live && w.start > Date.now() - 28 * 864e5); if (!L.length) return "";
  const n = Object.create(null); L.forEach(w => { const k = iaTxt(w.name, 40); if (k) n[k] = (n[k] || 0) + 1; });
  const S0 = L.flatMap(w => (w.ex || []).map(e => workSets(e).filter(s => +s.r > 0))).filter(s => s.length), nb = S0.map(s => s.length).sort((x, y) => x - y);
  const reps = S0.flat().map(s => +s.r).sort((x, y) => x - y), q = f => reps[Math.floor((reps.length - 1) * f)];
  return `${L.length} séance${L.length > 1 ? "s" : ""} (${Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ×${v}`).join(", ")})${nb.length ? `, le plus souvent ${nb[nb.length >> 1]} série${nb[nb.length >> 1] > 1 ? "s" : ""} de ${q(.25) === q(.75) ? q(.5) : `${q(.25)} à ${q(.75)}`} répétitions` : ""}`;
}
const IA_NIV = { 1: ["Débutant", "Moins de 6 mois d'entraînement"], 2: ["Intermédiaire", "Entre 6 mois et 3 ans"], 3: ["Confirmé", "Plus de 3 ans"] };
const iaNiv = () => { const n = +profile().level; return n === 1 || n === 2 || n === 3 ? IA_NIV[n] : null; };
// autres sports dits par la personne : liste (vide = aucun), ou null si elle n'a rien dit
function iaSportsDits() { const v = profile().trSports; return Array.isArray(v) ? v.map(x => iaTxt(x, 30)).filter(Boolean).slice(0, 10) : iaTxt(v, 120) ? [iaTxt(v, 120)] : null; }
// programme choisi dans l'app, et ses séances (jamais celui montré d'office tant que rien n'est choisi)
function iaProgramme() {
  const d = Store.get("program", {}) || {}, R = d.active && d.progs && d.progs[d.active]; if (!R || typeof progCur !== "function") return null;
  const name = iaTxt(R.name, 60); return name ? { name, ses: Object.keys(progCur()).map(n => iaTxt(n, 40)).filter(Boolean).slice(0, 7) } : null;
}
function iaSports() {
  const n = Object.create(null); for (let i = 0; i < 28; i++) (day(addDays(todayKey(), -i)).acts || []).forEach(a => { const k = iaTxt(a.type, 30); if (k) n[k] = (n[k] || 0) + 1; });
  return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ×${v}`).join(", ");
}

function iaCtx(pour) {
  const p = profile(), t = targets(), P = PN(), L = [], add = (l, v) => { if (v) L.push(`${l} : ${v}.`); };
  const age = iaNum(p.age, 5, 120), cm = iaNum(p.height, 80, 250), kg = iaPoids();
  L.push(`Profil : ${[p.sex === "m" ? "homme" : p.sex === "f" ? "femme" : "sexe non précisé", age && age + " ans", cm && cm + " cm", kg && kg + " kg"].filter(Boolean).join(", ")}.`);
  add("Objectif", (GOALS[p.goal] || GOALS.maintien).label);
  L.push(`Cibles du jour : ${t.kcal} kcal, P ${t.p} g, G ${t.c} g, L ${t.f} g.`);
  if (pour === "coach") {
    const niv = iaNiv(), pr = iaProgramme(), sp = iaSportsDits();
    if (niv) add("Niveau en musculation", `${niv[0].toLowerCase()} (${niv[1].toLowerCase()})`);
    if (pr) add("Programme choisi", pr.name + (pr.ses.length ? ` (${pr.ses.join(", ")})` : ""));
    add("Organisation habituelle des séances", iaTxt(p.trSplit, 120)); add("Séances notées sur 4 semaines", iaSeances());
    if (sp) add("Autres sports", sp.join(", ") || "aucun"); add("Autres sports notés sur 4 semaines", iaSports());
  }
  if (p.diet && p.diet !== "tout") add("Régime", iaLabs(P.diets, [p.diet]).join(""));
  add("Ne mange pas", [...iaLabs(P.avoid, p.avoid), iaTxt(p.avoidTxt)].filter(Boolean).join(", "));
  add("ALLERGIES, à respecter absolument", iaLabs(P.allergens, p.allergies).join(", "));
  add("Pays", iaPays()); add("Fait ses courses chez", iaMagasins());
  const eur = p.budget && iaNum(p.budget.amount, 1, 1e6), cur = p.budget && /^[A-Z]{3}$/.test(p.budget.cur) ? p.budget.cur : pnCurrency();
  if (eur) add("Budget courses", `${eur} ${cur} par ${p.budget.per === "mois" ? "mois" : "semaine"}`);
  add("Matériel de cuisine (n'utilise que celui-là)", iaMateriel());
  if (typeof suOn === "function" && suOn()) add("Compléments pris", suCfg().list.map(x => { const n = iaTxt(x && x.name, 40), d = n && iaNum(suDose(x), .01, 500); return n && n + (d ? ` ${suFmt(d)} g` : ""); }).filter(Boolean).slice(0, 15).join(", "));
  L.push("Ce qui n'est pas écrit ici n'est pas connu : ne le suppose pas. Ne donne aucun conseil médical : pour un problème de santé, renvoie vers un médecin.");
  return L.join(" ");
}
