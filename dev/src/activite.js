// ===================== ACTIVITÉ (05/12, « Stats du jour ») =====================
// Le SEUL endroit qui dit d'où viennent les pas et l'activité d'un jour, et combien de calories ont été brûlées.
// Spec : docs/superpowers/specs/2026-12-05-stats-du-jour-design.md ; explication pour tous : docs/domaines/nutrition.md (« Calories brûlées »).
//
// Sources, dans l'ordre :
//   1. Santé : le jour a `health` (aujourd'hui : le pont Apple Santé de l'ancienne app iPhone, platform_pwa.js onNativeHealth ;
//      plus tard : Apple Santé / Health Connect par l'app Expo, qui devra écrire `steps` et `health: { active, at }` dans le jour, ici).
//   2. Les pas notés à la main (« Suivi du jour », `steps`).
//   3. Rien : on n'invente aucun chiffre (l'écran montre « — »).
//
// Calcul des calories brûlées d'un jour :
//   base  = métabolisme de repos (Mifflin-St Jeor, bmr) × part de la journée écoulée (aujourd'hui) ; journée entière pour un jour fini.
//   dig   = digestion : 10 % de ce qu'on doit manger ce jour-là (tDay(k).kcal) × la même part de la journée (choix 2 de Vuthy, 05/12).
//           Mifflin-St Jeor est mesuré à jeun : la digestion n'y est pas, on l'ajoute. Moyenne connue, donc rien à noter
//           et pas de saut à chaque repas ; l'écran la montre dans la ligne du repos (« digestion comprise : N kcal »).
//   avec une montre (Santé donne des kcal actives > 0) : base + dig + 0,85 × kcal actives (les montres surestiment : on garde 85 %).
//           Les pas, la séance et le sport ne s'ajoutent pas : la montre les a déjà comptés.
//   sinon : base + dig + pas × 0,04 kcal × poids / 70 (≈ 0,04 kcal par pas pour 70 kg)
//               + séances terminées (workoutKcal, energy.js : le chiffre de fin de séance, seulement le surplus au-dessus du repos)
//               + sport noté (acts[].kcal, déjà calculé à la saisie).
// Règle MacroFactor : ces calories sont MONTRÉES, jamais ajoutées à ce qu'on peut manger (targets / tDay n'y touchent pas) ;
// la vraie dépense est rattrapée chaque lundi par l'ajustement d'après le poids et ce qu'on mange (weeklyAdjust).
const ACT_STEP_GOAL = 10000;
const ACT_STEP_KCAL = 0.04; // kcal par pas, pour 70 kg
const ACT_WATCH = 0.85;     // part gardée des kcal actives de la montre
const ACT_DIG = 0.10;       // digestion : part de ce qu'on doit manger dans la journée
const ACT_HEALTH_H = 20;    // un jour passé lu par Santé avant 20 h ce jour-là est partiel (même règle que Nutrition, STEP_HEALTH_H)

// hasSteps : des pas sont vraiment enregistrés ce jour-là (Santé peut donner l'activité sans les pas : on montre alors « — », pas « 0 »)
// partial : jour passé dont Santé a été lu pour la dernière fois avant 20 h ce jour-là (l'app n'écrit que les chiffres « jusqu'ici »
//   d'aujourd'hui) : les pas et la montre sont incomplets, donc le jour compte comme non noté (pas de chiffre faux). Aujourd'hui n'est
//   jamais partiel (« jusqu'ici » est juste). Nutrition lit steps et hasSteps : ne pas les renommer sans la prévenir.
function actSource(k) {
  const d = day(k), has = d.steps != null && d.steps !== "" && +d.steps >= 0;
  if (d.health) {
    const at = d.health.at || null, partial = k < todayKey() && !(at >= parseKey(k).getTime() + ACT_HEALTH_H * 36e5);
    if (partial) return { kind: "sante", steps: 0, hasSteps: false, active: null, at, partial: true };
    return { kind: "sante", steps: has ? +d.steps : 0, hasSteps: has, active: d.health.active != null ? +d.health.active : null, at, partial: false };
  }
  if (+d.steps > 0) return { kind: "main", steps: +d.steps, hasSteps: true, active: null, at: null, partial: false };
  return { kind: null, steps: 0, hasSteps: false, active: null, at: null, partial: false };
}
// part de la journée écoulée : 1 pour un jour fini, 0 pour un jour à venir
function actDayPart(k) {
  const t = todayKey(); if (k < t) return 1; if (k > t) return 0;
  const n = new Date(); return (n.getHours() * 60 + n.getMinutes()) / 1440;
}
function actBurn(k) {
  const now = Date.now(), S0 = actSource(k), d = day(k), w = latestWeight();
  const part = actDayPart(k), base = r0(bmr(profile(), w) * part), dig = part > 0 ? r0(ACT_DIG * tDay(k).kcal * part) : 0;
  const ws = workouts().filter(x => dateKey(new Date(x.start)) === k);
  const min = ws.reduce((m, x) => m + sxDurMs(x, now) / 60000, 0); // sans les pauses
  const acts = d.acts || [];
  const R = { base, dig, steps: S0.steps, min: Math.round(min), done: ws.some(x => !x.live), live: ws.some(x => x.live),
    sportMin: r0(acts.reduce((s, a) => s + (+a.min || 0), 0)), src: S0 };
  if (S0.kind === "sante" && S0.active > 0) { const montre = r0(ACT_WATCH * S0.active); return Object.assign(R, { mode: "montre", montre, total: base + dig + montre }); }
  const pas = r0(S0.steps * ACT_STEP_KCAL * w / 70);
  const seance = r0(ws.filter(x => !x.live).reduce((s, x) => s + workoutKcal(x), 0)); // une séance en cours compte à la fin
  const sport = r0(acts.reduce((s, a) => s + (+a.kcal || 0), 0));
  return Object.assign(R, { mode: "pas", pas, seance, sport, total: base + dig + pas + seance + sport });
}
// moyenne par jour des n derniers jours finis (hier en arrière) : jamais de NaN, même sans rien de noté
function actAvg(n) {
  const t = todayKey(), L = [...Array(n)].map((_, i) => actBurn(addDays(t, -1 - i)));
  const m = f => r0(L.reduce((s, x) => s + (x[f] || 0), 0) / n);
  const o = { base: m("base"), dig: m("dig"), pas: m("pas"), seance: m("seance"), sport: m("sport"), montre: m("montre"), n, withSteps: L.filter(x => x.src.hasSteps).length };
  // withSteps : jours avec des pas notés. Un jour sans pas compte 0 pour les pas (honnête pour l'affichage) : pour une CIBLE,
  // ne pas utiliser cette moyenne telle quelle (filtrer sur ces jours-là ou garder la formule), remarque de Nutrition du 05/12.
  o.total = o.base + o.dig + o.pas + o.seance + o.sport + o.montre; // la somme des lignes affichées, au kcal près
  return o;
}
// Profil : la carte « Santé » (bientôt). L'interrupteur est grisé et sans action tant que l'app Expo ne lit pas
// Apple Santé / Health Connect (feuille de route, étape 9) ; ce jour-là, il écrira steps et health dans le jour.
function santeCardHTML() {
  return `<div class="card act-sante"><div class="row between" style="align-items:center"><h2 style="margin:0">Santé</h2><span class="hsoon">bientôt</span></div>
    <div class="act-sw"><span class="act-swt"><b>Connecter Santé</b><span>Tes pas et ton activité arriveront tout seuls : Apple Santé sur iPhone, Health Connect sur Android.</span></span><span class="act-tg" role="switch" aria-checked="false" aria-disabled="true" aria-label="Connecter Santé (bientôt)"><i></i></span></div>
    <p class="xs mut" style="margin:8px 0 0">En attendant, note tes pas dans « Suivi du jour » (Accueil › Stats du jour › « ＋ Ajouter mes pas »).</p></div>`;
}
