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
// Réglages › Langue et unités (28/12, reglages.js) : l'ancien écran « Unités » y mène
Object.assign(ACT, { uGo: () => rgGo("langue") });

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
  uTripYes: el => { closeSheet(); uTripAnswer(true, el.dataset.v, el.dataset.b === "1"); render(); toast(`Charges en ${el.dataset.v} · Réglages › Langue et unités pour changer`); },
  uTripNo: () => closeSheet()
});
if (ACT.startW) { const sw0 = ACT.startW; ACT.startW = function () { const had = !!liveWorkout(), r = sw0.apply(this, arguments);
  if (!had && liveWorkout() && !(typeof inExpo === "function" && inExpo())) { const a = uTripAsk(); if (a) setTimeout(() => openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 4px">${esc(a.title)}</h2><p class="sm mut" style="margin:0 0 14px">${esc(a.msg)}</p>
    <div class="row" style="gap:8px"><button class="sec grow" data-act="uTripNo">Non merci</button><button class="grow" data-act="uTripYes" data-v="${a.to}" data-b="${a.back ? 1 : 0}">Oui, en ${a.to}</button></div></div>`), 350); }
  return r; }; }
