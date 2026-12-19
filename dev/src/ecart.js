// ===================== LISSER UN ÉCART (Nutrition, nuit du 19/12, décision de Vuthy : Q53 B · Q54 +300 kcal · Q55) =====================
// Le lendemain matin (journée d'hier finie), si hier a dépassé l'objectif d'au moins 300 kcal, une carte en haut du journal
// propose de répartir l'écart sur les 3 prochains jours (4 si l'écart dépasse 1 000 kcal), au plus −300 kcal par jour,
// jamais sous le repère minimum de l'app (kcalFloor, nutrition.js). Ce qui ne rentre pas est laissé de côté.
// Seuls les glucides et les lipides baissent ; les protéines ne bougent jamais. Pas proposé en prise de masse.
// Proposé une seule fois par écart (« Non merci » = plus jamais pour cet écart), jamais pendant la saisie.
// Une fois accepté, le plan ne bouge plus tout seul (baisses fixées le jour de « Répartir ») ; « Arrêter » rend l'objectif
// normal dès aujourd'hui. Le bilan du lundi compare à l'objectif de base (targets(), jamais touché ici).
// Données : profile.ecart = { plan: { from, start, cuts: [kcal…], ex, stop }, seen: { jour: "ok" | "no" } } — rangé avec les
// réglages nutrition (profil : hors ligne, synchronisé). Écrit seulement quand la personne touche un bouton, jamais tout seul.
// Jamais de rouge, aucun mot qui juge.
// « var » et non « const » : le 1er dessin de l'app (actions.js) a lieu avant ce fichier.
var EC_MIN = 300;      // Q54 : hier au moins +300 kcal au-dessus de l'objectif
var EC_DAYS = 3;       // Q55 : 3 jours…
var EC_DAYS_BIG = 4;   // … 4 si l'écart dépasse 1 000 kcal
var EC_BIG = 1000;
var EC_MAX = 300;      // Q55 : au plus −300 kcal par jour
var ecNb = n => Math.round(+n || 0).toLocaleString("fr-FR");

function ecCfg() { const o = (Store.get("profile", {}) || {}).ecart; return o && typeof o === "object" ? o : {}; }
function ecSetCfg(fn) { const pr = clone(Store.get("profile", {}) || {}) || {}; const o = Object.assign({}, pr.ecart || {}); o.seen = Object.assign({}, o.seen || {}); fn(o);
  const ks = Object.keys(o.seen).sort(); ks.slice(0, Math.max(0, ks.length - 30)).forEach(x => delete o.seen[x]); // on garde les 30 dernières réponses
  pr.ecart = o; Store.set("profile", pr); }
// objectif « de base » d'un jour (sans lissage), le même que celui du journal sans plan
var ecBase = k => typeof dayTargetsBase === "function" ? dayTargetsBase(k) : Object.assign({}, targets());
// place du jour dans le plan (0 = jour 1), ou -1
function ecIdx(P, k) { if (!P || !P.start || !Array.isArray(P.cuts)) return -1; for (let i = 0; i < P.cuts.length; i++) if (addDays(P.start, i) === k) return i; return -1; }
// baisse prévue pour ce jour (0 si pas de plan, jour hors plan ou plan arrêté avant ce jour)
function ecCutAt(k) { const P = ecCfg().plan, i = ecIdx(P, k); if (i < 0 || (P.stop && k >= P.stop)) return 0; return Math.max(0, Math.round(+P.cuts[i] || 0)); }
// objectif du jour pendant le lissage : kcal − baisse (jamais sous le repère minimum), glucides et lipides baissés en proportion,
// protéines intactes. Appelé par dayTargets (nutri2.js) ; « ecBase » = l'objectif de base, pour « au lieu de ».
function ecApply(k, T) {
  const G = GOALS[profile().goal] || GOALS.maintien; if (G.factor > 0) return T; // passé en prise de masse pendant un plan : plus de baisse (relecture du 19/12)
  const cut0 = ecCutAt(k); if (!cut0 || !T || !T.kcal) return T;
  const cut = Math.min(cut0, Math.max(0, T.kcal - kcalFloor(profile()))); if (cut <= 0) return T;
  const c = +(T.c ?? T.g) || 0, f = +(T.f ?? T.l) || 0, cK = c * 4, fK = f * 9, s = cK + fK; if (s <= 0) return T;
  const nc = Math.max(0, r0(c - cut * cK / s / 4)), nf = Math.max(0, r0(f - cut * fK / s / 9));
  const P = ecCfg().plan, i = ecIdx(P, k);
  return Object.assign({}, T, { kcal: T.kcal - cut, c: nc, g: nc, f: nf, l: nf, ecBase: T.kcal, ecCut: cut, ecDay: i + 1, ecOf: P.cuts.length });
}
// plan en cours aujourd'hui (pas fini, pas arrêté)
function ecActive(k) { k = k || todayKey(); const P = ecCfg().plan; if (!P || !P.start) return false; const i = ecIdx(P, k); return i >= 0 && !(P.stop && k >= P.stop) && !((GOALS[profile().goal] || GOALS.maintien).factor > 0); }
// écart d'hier à proposer, ou null. Calcul fait au moment où on regarde : les baisses sont fixées seulement par « Répartir ».
function ecOffer() {
  const p = profile(), G = GOALS[p.goal] || GOALS.maintien; if (G.factor > 0) return null; // pas en prise de masse (à valider, V242)
  const T0 = todayKey(), y = addDays(T0, -1), C = ecCfg();
  if (C.seen && C.seen[y]) return null;           // déjà répondu pour cet écart (« Répartir » ou « Non merci »)
  if (ecActive(T0)) return null;                  // pas de 2e plan pendant un lissage en cours (à valider, V243)
  if (ecIdx(C.plan, y) >= 0) return null;         // hier faisait partie d'un plan (en cours, fini ou arrêté) : jamais de nouvelle carte (relecture du 19/12)
  const d = day(y); if (d.incomplete || !(d.entries || []).length) return null; // rien noté ou journée mal notée : rien
  const base = ecBase(y).kcal, ex = Math.round(dayTotals(y).kcal - base); if (!(ex >= EC_MIN)) return null;
  const n = ex > EC_BIG ? EC_DAYS_BIG : EC_DAYS, per = Math.min(EC_MAX, Math.round(ex / n)), floor = kcalFloor(p);
  const cuts = []; for (let i = 0; i < n; i++) cuts.push(Math.max(0, Math.min(per, ecBase(addDays(T0, i)).kcal - floor)));
  const used = cuts.reduce((a, b) => a + b, 0); if (used <= 0) return null; // déjà au repère minimum : rien à proposer
  return { from: y, start: T0, ex, n, per, cuts, used, floor, low: cuts.some(c => c < per) };
}
// textes (les mêmes sur l'iPhone, envoyés par le pont)
function ecOfferTxt(O) {
  const same = O.cuts.every(c => c === O.cuts[0]), mx = Math.max(...O.cuts);
  const part = O.used < O.ex - O.n ? `en répartir ${ecNb(O.used)} sur les ${O.n} prochains jours` : `les répartir sur les ${O.n} prochains jours`;
  return { title: `Hier : +${ecNb(O.ex)} kcal`, body: `Tu veux ${part} ? ${same ? "" : "Jusqu'à "}−${ecNb(mx)}\u00a0kcal par jour, tes protéines ne bougent pas.`,
    ok: "Répartir", no: "Non merci" };
}
function ecPlanTxt(k) {
  k = k || todayKey(); if (!ecActive(k)) return null; const P = ecCfg().plan, i = ecIdx(P, k), n = P.cuts.length;
  let left = 0; for (let j = i + 1; j < n; j++) left += Math.max(0, +P.cuts[j] || 0);
  return { title: `Écart lissé · jour ${i + 1} sur ${n}`, stop: "Arrêter",
    body: left > 0 ? `Encore ${ecNb(left)} kcal à répartir. Jamais plus de ${EC_MAX} kcal en moins par jour.` : "Dernier jour : demain, ton objectif habituel revient.", left, day: i + 1, of: n };
}
// réponse à la carte : "ok" (Répartir : baisses fixées maintenant), "no" (Non merci : plus jamais pour cet écart)
function ecAnswer(a) {
  const O = ecOffer(); if (!O) return false;
  ecSetCfg(o => { o.seen[O.from] = a === "ok" ? "ok" : "no"; if (a === "ok") o.plan = { from: O.from, start: O.start, cuts: O.cuts, ex: O.ex }; });
  return true;
}
// « Arrêter » : l'objectif redevient normal dès aujourd'hui (les jours passés gardent leur objectif)
function ecStop() { if (!ecActive()) return false; const T0 = todayKey();
  ecSetCfg(o => { o.plan = Object.assign({}, o.plan, { stop: T0 });
    for (let i = 0; i < o.plan.cuts.length; i++) { const k = addDays(o.plan.start, i); if (k > T0) break; if (!o.seen[k]) o.seen[k] = "plan"; } }); // jours du plan : déjà vus
  return true; }
// état pour l'iPhone (pont « day ») : carte proposée (aujourd'hui seulement), plan du jour, ligne sous l'anneau
function ecState(k) {
  k = k || todayKey(); const T0 = todayKey(), O = k === T0 ? ecOffer() : null, T = dayTargets(k);
  return { offer: O ? ecOfferTxt(O) : null, plan: k === T0 ? ecPlanTxt(k) : null, line: T && T.ecBase ? `Objectif ${ecNb(T.kcal)} au lieu de ${ecNb(T.ecBase)}` : "" };
}
// ---- web ----
function ecOfferHTML() {
  const O = ecOffer(); if (!O) return ""; const X = ecOfferTxt(O);
  return `<div class="card ecoffer"><b>${esc(X.title)}</b><p class="sm">${esc(X.body)}</p>
    <div class="row" style="gap:8px"><button class="grow" data-act="ecOk">${X.ok}</button><button class="sec grow" data-act="ecNo">${X.no}</button></div></div>`;
}
function ecLineHTML(T) { return T && T.ecBase ? `<div class="ecline sm">Objectif ${ecNb(T.kcal)} au lieu de ${ecNb(T.ecBase)}</div>` : ""; }
function ecPlanHTML() {
  const X = ecPlanTxt(); if (!X) return "";
  return `<div class="card ecplan"><div class="row between"><b class="sm">${esc(X.title)}</b><button class="ghost small" data-act="ecStop" aria-label="Arrêter le lissage de l'écart">${X.stop}</button></div><p class="xs mut">${esc(X.body)}</p></div>`;
}
Object.assign(ACT, {
  ecOk: () => { const O = ecOffer(); if (O && ecAnswer("ok")) toast(`Réparti : −${ecNb(O.cuts[0])} kcal aujourd'hui`); render(); },
  ecNo: () => { ecAnswer("no"); render(); },
  ecStop: () => { if (ecStop()) toast("Objectif habituel dès aujourd'hui"); render(); },
});
