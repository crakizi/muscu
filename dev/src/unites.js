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
const U_LB = 0.45359237; // 1 livre en kg (valeur exacte, définition internationale)
const UNI = (() => {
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
// inscription : la 1re écriture du profil d'un nouveau compte garde l'unité du pays (déjà cochée), pour qu'elle ne bouge plus ensuite
(function () {
  const set0 = Store.set;
  Store.set = function (id, obj) {
    if (id === "profile" && obj && typeof obj === "object" && !obj.pv && uNewAcct()) { const c = UNI.country(uLocales()), o = Object.assign({}, obj);
      if (!UNI.isU(o.uW)) o.uW = c; if (!UNI.isU(o.uB)) o.uB = c; obj = o; }
    return set0.apply(this, [id, obj, ...[].slice.call(arguments, 2)]);
  };
})();

// ---------- charge conseillée en livres : calculée en kg comme avant, cran de 5 lb, arrondie aux vrais disques ----------
if (typeof incOf === "function") { const inc0 = incOf; incOf = function () { return uW() === "lb" ? UNI.STEP * U_LB : inc0.apply(this, arguments); }; }
if (typeof suggestion === "function") { const sug0 = suggestion; suggestion = function () { const s = sug0.apply(this, arguments); if (!s || uW() !== "lb") return s;
  const o = Object.assign({}, s); ["w", "top", "start"].forEach(k => { if (o[k] > 0) o[k] = uWSnap(o[k]); });
  if (typeof sugPill === "function" && (!o.mt || o.mt === "wr")) o.text = sugPill(o).goal; return o; }; }
// barre en livres : tant que la barre n'a pas été réglée autrement que par défaut, 45 lb (barre droite), 25 lb (EZ)
function uBarLb(kind, v) {
  if (uW() !== "lb" || typeof BAR_DEFAULT === "undefined" || v == null || v !== BAR_DEFAULT[kind] || UNI.BAR[kind] == null) return v; return UNI.BAR[kind] * U_LB; }

// ---------- Profil › Unités ----------
function viewUnites() {
  const w = uW(), b = uB();
  const seg = (k, cur, lab) => `<div class="segtabs psegs" role="radiogroup" aria-label="${lab}">${["kg", "lb"].map(u => `<button role="radio" aria-checked="${u === cur}" class="${u === cur ? "on" : ""}" data-act="uSet" data-k="${k}" data-v="${u}">${u === "kg" ? "kg" : "lb"}</button>`).join("")}</div>`;
  const row = (t, sub, right) => `<div class="prow-in"><div class="grow"><div class="b sm">${t}</div><div class="xs mut">${sub}</div></div>${right}</div>`;
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="${S.uFrom === "rmuscu" ? "rmuscu" : "profile"}" aria-label="Retour">‹</button><h1 style="margin:0">Unités</h1></div>
    <div class="plist" style="margin-top:12px">
      ${row("Charges", "séance, disques, records, programmes", seg("uW", w, "Unité des charges"))}
      ${row("Poids du corps", "pesée, bilan, objectifs", seg("uB", b, "Unité du poids du corps"))}
    </div>
    <p class="xs mut" style="margin:8px 4px">Tout reste enregistré en kg : changer d'unité ne modifie aucune séance ni aucune pesée.${w === "lb" ? " Disques en livres : 45, 35, 25, 10, 5 et 2,5 lb · barre 45 lb." : ""}</p>`;
}
Object.assign(ACT, {
  uGo: el => { S.uFrom = el.dataset.v || "profile"; S.tab = "unites"; render(); window.scrollTo(0, 0); },
  uSet: el => { const k = el.dataset.k, v = el.dataset.v; if ((k !== "uW" && k !== "uB") || !UNI.isU(v)) return;
    const o = { [k]: v }; if (k === "uW") o.uTrip = {}; // choisi à la main : la proposition du voyage repart de zéro
    setProfileKeys(o); render(); }
});
if (typeof NAV_OF !== "undefined") NAV_OF.unites = "home";
// Profil › Réglages : « ⚖️ Unités » juste sous « Sons et vibrations »
(function () { const vp0 = viewProfile; viewProfile = function () { const h = vp0.apply(this, arguments), w = uW(), b = uB();
  const r = `<div class="prow-in" data-act="uGo" data-v="profile"><div class="grow b sm">⚖️ Unités</div><span class="xs mut">${w === b ? w : `${w} · corps ${b}`} ›</span></div>`;
  const at = h.indexOf('<div class="prow-in" data-act="sndGo" data-v="profile">'); if (at < 0) return h;
  const end = h.indexOf("</div></div>", at); return end < 0 ? h : h.slice(0, end + 12) + r + h.slice(end + 12); }; })();
// Réglages muscu : la ligne « Unités » mène à Profil › Unités (seul endroit où on les change)
if (typeof viewRegMuscu === "function") { const vr0 = viewRegMuscu; viewRegMuscu = function () { let h = vr0.apply(this, arguments); const w = uW();
  h = h.replace(/<div class="prow-in"><div class="grow"><div class="b sm">Unités<\/div><div class="xs mut">[^<]*<\/div><\/div><span class="sm b">kg<\/span><\/div>/,
    `<div class="prow-in" data-act="uGo" data-v="rmuscu"><div class="grow"><div class="b sm">Unités ›</div><div class="xs mut">charges et poids du corps (Profil › Unités)</div></div><span class="sm b">${w}</span></div>`);
  // disques en livres : le plus petit disque est 2,5 lb (le réglage en kg reste gardé pour le retour en kg)
  if (w === "lb") h = h.replace(/<select data-input="rmPlate"[\s\S]*?<\/select>/, `<span class="sm b">2,5 lb</span>`);
  return h; }; }

// ---------- en voyage : une seule proposition au début d'une séance (fuseau horaire) ----------
// web : feuille du bas ; app iPhone : alerte native (le pont lit uTripAsk / uTripAnswer)
function uTripAsk() {
  const sp = Store.get("profile", null) || {}, cur = uW(), x = UNI.trip(cur, UNI.zone(uTz()), sp.uTrip);
  if (!x) return null; setProfileKeys({ uTrip: x.save });
  return x.ask ? { to: x.ask, from: cur, back: x.back, title: x.back ? `Revenir en ${x.ask} ?` : `Passer en ${x.ask} ?`,
    msg: x.back ? `Tu es rentré : les charges reviennent en ${x.ask === "kg" ? "kilos" : "livres"}.` : `Ici, les disques sont en ${x.ask === "lb" ? "livres" : "kilos"}. Tes séances restent les mêmes, seul l'affichage change.` } : null;
}
function uTripAnswer(yes, to, back) {
  if (!yes || !UNI.isU(to)) return false; const cur = uW();
  setProfileKeys(back ? { uW: to, uTrip: {} } : { uW: to, uTrip: { asked: to, home: cur } }); return true;
}
Object.assign(ACT, {
  uTripYes: el => { closeSheet(); uTripAnswer(true, el.dataset.v, el.dataset.b === "1"); render(); toast(`Charges en ${el.dataset.v} · Profil › Unités pour changer`); },
  uTripNo: () => closeSheet()
});
if (ACT.startW) { const sw0 = ACT.startW; ACT.startW = function () { const had = !!liveWorkout(), r = sw0.apply(this, arguments);
  if (!had && liveWorkout() && !(typeof inExpo === "function" && inExpo())) { const a = uTripAsk(); if (a) setTimeout(() => openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 4px">${esc(a.title)}</h2><p class="sm mut" style="margin:0 0 14px">${esc(a.msg)}</p>
    <div class="row" style="gap:8px"><button class="sec grow" data-act="uTripNo">Non merci</button><button class="grow" data-act="uTripYes" data-v="${a.to}" data-b="${a.back ? 1 : 0}">Oui, en ${a.to}</button></div></div>`), 350); }
  return r; }; }
