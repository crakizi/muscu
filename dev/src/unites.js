// ===================== LIVRES (lb) : décision Séance 10 de Vuthy (18/12/2026) =====================
// « Avant l'App Store, sans rien ajouter à l'écran de séance. 1) À l'inscription, kg ou lb déjà coché selon le pays du téléphone.
// 2) Profil › Unités : charges et poids du corps réglés séparément, seul endroit où on les change. 3) En voyage : une seule proposition
// au début d'une séance (« Passer en lb ? », puis au retour « Revenir en kg ? »). Tout reste stocké en kg ; l'affichage en lb est
// arrondi aux vrais disques. Pas de choix par exercice. » (voyage : fuseau horaire seulement, le pays du réseau n'est pas lisible sur iPhone)
//
// LE PLUS IMPORTANT : aucune donnée ne change. Tout reste en kg dans les séances, les pesées, les records et la synchro (l'ancienne app
// iPhone et les amis lisent toujours des kg). Les livres ne sont qu'une façon d'afficher et de taper :
//  · saisie en lb → kg en précision pleine (100 lb = 45,359237 kg, jamais arrondi à l'enregistrement) → relu 100 lb, sans dérive (V321) ;
//  · une case qu'on ne retouche pas n'est jamais réécrite (pas de conversion aller-retour) ;
//  · réglages absents = kg (tous les comptes existants : rien ne bouge). Nouveaux champs du profil : uW (charges), uB (poids du corps),
//    uTrip (proposition du voyage). Aucun champ renommé.
// Mêmes règles dans l'app iPhone : mobile/src/data/unites.ts (testées ensemble par dev/testlivres.py).
var U_LB = 0.45359237; // « var » : ce fichier est chargé tôt, les aides servent dès le 1er dessin // 1 livre en kg (valeur exacte, définition internationale)
var UNI = (() => {
  const PLATES = [45, 35, 25, 10, 5, 2.5]; // disques en livres (décision)
  const BAR = { barre: 45, ez: 25, smith: null }; // barre droite 45 lb ; EZ 25 lb (V324) ; Smith : à régler
  const STEP = 5; // pas des − / + du pavé en lb (décision), cran de la charge conseillée
  const CC = ["US", "PR", "LR", "MM"]; // pays où les salles sont en livres (V322)
  const TZ = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Boise|Detroit|Menominee|Puerto_Rico|Indiana\/[A-Za-z_]+|Kentucky\/[A-Za-z_]+|North_Dakota\/[A-Za-z_]+)|Pacific\/Honolulu|Africa\/Monrovia|Asia\/(Yangon|Rangoon)|US\/[A-Za-z_-]+)$/;
  const isU = u => u === "lb" || u === "kg";
  const near = (x, k) => Math.abs(x * k - Math.round(x * k)) < 1e-6;
  // charge affichée : kg tel quel ; lb exact au centième s'il a été tapé en lb, sinon au dixième (80 kg → 176,4 lb)
  const show = (kg, u) => { if (kg == null || u !== "lb") return kg; const x = kg / U_LB; return near(x, 100) ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10; };
  const toKg = (x, u) => (x == null || u !== "lb" ? x : x * U_LB);
  const num = v => String(Math.round(v * 100) / 100).replace(".", ",");
  const txt = (kg, u) => `${num(show(+kg || 0, u))} ${u === "lb" ? "lb" : "kg"}`;
  // vraie charge en livres : une valeur venue des kg (conseil, gris de la dernière fois, échauffement) est arrondie au cran (5 lb) ;
  // une valeur déjà ronde en livres (tapée en lb : au demi près) est gardée telle quelle
  function snap(kg, u, step) {
    if (u !== "lb" || !(kg > 0)) return kg; const lb = kg / U_LB, s = step > 0 ? step : STEP;
    if (near(lb, 2)) return kg;
    let r = Math.round(lb / s) * s; if (!r) r = Math.max(2.5, Math.round(lb / 2.5) * 2.5);
    return r * U_LB;
  }
  // − / + du pavé : dans l'unité affichée (5 lb), puis en kg (kg : exactement le calcul d'avant)
  const stepBy = (kg, u, step, dir) => { const d = u === "lb" ? show(kg ?? 0, u) : kg ?? 0; const n = Math.max(0, Math.round((d + dir * step) * 100) / 100); return toKg(n, u); };
  // disques par côté en livres (même calcul que platesFor, en lb)
  function plates(total, bar) {
    const per = Math.round((total - bar) / 2 * 100) / 100; if (per < 0) return null; let r = per; const out = [];
    PLATES.forEach(p => { while (r >= p - 1e-9) { out.push(p); r = Math.round((r - p) * 100) / 100; } }); return { per, out, rest: r };
  }
  const vol = (kg, u) => Math.round(u === "lb" ? kg / U_LB : kg);
  // poids du corps : au dixième
  const bShow = (kg, u) => (kg == null || u !== "lb" ? kg : Math.round(kg / U_LB * 10) / 10);
  const bTxt = (kg, u) => `${num(bShow(+kg || 0, u))} ${u === "lb" ? "lb" : "kg"}`;
  // pays du téléphone (« fr-FR », « en-US »…) → unité de départ
  function country(locales) {
    for (const l of locales || []) { const m = /[-_]([A-Za-z]{2})(?:[-_]|$)/.exec(String(l || "")); if (m) return CC.includes(m[1].toUpperCase()) ? "lb" : "kg"; }
    return "kg";
  }
  const zone = tz => (TZ.test(String(tz || "")) ? "lb" : "kg");
  // voyage : cur = unité des charges, z = unité du fuseau horaire, t = { asked, home } enregistré
  // → null (rien) ou { ask: unité proposée | null, back: retour de voyage, save: nouvel état à enregistrer dès qu'on demande }
  function trip(cur, z, t) {
    t = t || {};
    if (isU(t.home) && t.home !== cur) return z === t.home ? { ask: t.home, back: true, save: {} } : null; // passé en lb pour le voyage
    if (z !== cur) return t.asked === z ? null : { ask: z, back: false, save: { asked: z } };
    return t.asked || t.home ? { ask: null, back: false, save: {} } : null; // revenu sans avoir changé : le prochain voyage redemandera
  }
  return { LB: U_LB, PLATES, BAR, STEP, CC, show, toKg, num, txt, snap, stepBy, plates, vol, bShow, bTxt, country, zone, trip, isU };
})();

// ---------- réglages (profil) ----------
const uLocales = () => { try { return [...(navigator.languages || []), navigator.language, Intl.DateTimeFormat().resolvedOptions().locale]; } catch (e) { return []; } };
const uTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } };
// nouveau compte (mêmes règles que profilnut.js) : rien d'enregistré d'un compte d'avant
function uNewAcct() { const sp = Store.get("profile", null); return !(sp && sp.pv) && typeof profileBase === "function" && typeof PROFILE_NEUTRAL !== "undefined" && profileBase() === PROFILE_NEUTRAL; }
function uOf(k) { const sp = Store.get("profile", null) || {}; return UNI.isU(sp[k]) ? sp[k] : uNewAcct() ? UNI.country(uLocales()) : "kg"; }
function uW() { return uOf("uW"); } // charges (séance, records, programmes)
function uB() { return uOf("uB"); } // poids du corps (pesée, bilan, objectifs)
function uWLab() { return uW(); }
function uBLab() { return uB(); }
function uWShow(kg) { return UNI.show(kg, uW()); }
function uWIn(x) { return UNI.toKg(x, uW()); }
function uWNum(kg) { return UNI.num(UNI.show(+kg || 0, uW())); }
function uWTxt(kg) { return UNI.txt(kg, uW()); }
function uWSnap(kg) { return UNI.snap(kg, uW()); }
function uWVol(kg) { return UNI.vol(kg, uW()); }
function uBShow(kg) { return UNI.bShow(kg, uB()); }
function uBIn(x) { return UNI.toKg(x, uB()); }
function uBNum(kg) { return UNI.num(UNI.bShow(+kg || 0, uB())); }
function uBTxt(kg) { return UNI.bTxt(kg, uB()); }
// poids du corps écrit comme avant en kg (« 80.2 kg ») ; en livres, converti (« 176,8 lb »)
// en kg, au dixième à l'affichage seulement : un poids tapé en lb (180 lb = 81,6466… kg) ne s'écrit pas 81.6466266 (relecture du 20/12)
function uB10(v) { return typeof v === "number" && isFinite(v) ? Math.round(v * 10) / 10 : escv(v); }
function uBk(v) { return uB() === "lb" ? uBTxt(v) : `${uB10(v)} kg`; }
function uBn(v) { return uB() === "lb" ? uBNum(v) : uB10(v); }
// champ de saisie : valeur montrée, et relue (une valeur pas retouchée garde son kg d'origine : pas d'aller-retour)
function uBVal(kg) { return kg != null && kg !== "" && +kg > 0 ? (uB() === "lb" ? UNI.bShow(+kg, "lb") : uB10(+kg)) : escv(kg); } // kg : au dixième (relecture du 20/12)
function uBRead(x, orig) { if (!(x > 0)) return x; if (+orig > 0 && Math.abs(uBVal(+orig) - x) < 1e-9) return +orig; return uB() === "lb" ? x * U_LB : x; }
function uWVal(kg) { return uW() === "lb" && kg != null && kg !== "" && +kg > 0 ? UNI.show(+kg, "lb") : escv(kg); }
function uWRead(x, orig) { if (!(x > 0) || uW() !== "lb") return x; if (+orig > 0 && Math.abs(UNI.show(+orig, "lb") - x) < 1e-9) return +orig; return x * U_LB; }
// barre en livres : tant que la barre n'a pas été réglée autrement que par défaut, 45 lb (barre droite), 25 lb (EZ) (extras.js barKg)
function uBarLb(kind, v) {
  if (uW() !== "lb" || typeof BAR_DEFAULT === "undefined" || v == null || v !== BAR_DEFAULT[kind] || UNI.BAR[kind] == null) return v; return UNI.BAR[kind] * U_LB; }
