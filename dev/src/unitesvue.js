// ===================== LIVRES (lb) : écrans et accroches (décision Séance 10 du 18/12) — règles et aides : unites.js =====================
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
// ---------- Profil › Unités ----------
function viewUnites() {
  const w = uW(), b = uB();
  const seg = (k, cur, lab) => `<div class="segtabs psegs" role="radiogroup" aria-label="${lab}">${["kg", "lb"].map(u => `<button role="radio" aria-checked="${u === cur}" class="${u === cur ? "on" : ""}" data-act="uSet" data-k="${k}" data-v="${u}">${u === "kg" ? "kg" : "lb"}</button>`).join("")}</div>`;
  const row = (t, sub, right) => `<div class="prow-in"><div class="grow"><div class="b sm">${t}</div><div class="xs mut">${sub}</div></div>${right}</div>`;
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="${S.uFrom === "rmuscu" ? "rmuscu" : "profile"}" aria-label="Retour">‹</button><h1 style="margin:0">Unités</h1></div>
    <div class="plist" style="margin-top:12px">
      ${row("Charges", "séance, disques, records, programmes", seg("uW", w, "Unité des charges"))}
      ${row(I18N.chain.length ? t("Poids du corps (mesure)") : "Poids du corps", "pesée, bilan, objectifs", seg("uB", b, "Unité du poids du corps"))}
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
