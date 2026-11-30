// Catalogue d'exercices free-exercise-db (bloc « Exercices », 30/11) pour le moteur web de l'app.
// Tant que l'app web publiée ne l'a pas (avant le « publie » de Vuthy), le pont l'injecte : mêmes données
// (src/data/exlib.json, généré par dev/tools/exlib.py) et même chargeur que dev/src/exlib.js.
export type ExLibData = { lib: unknown[][]; en: Record<string, string[]>; eq: Record<string, string> };

// copie du chargeur de dev/src/exlib.js (exLibLoad) : ajoute dans EX sans jamais remplacer, puis redessine l'écran
const LOADER = `window.exLibLoad = function (rerender) {
  var G = { delt_ant: "Épaules", delt_lat: "Épaules", delt_post: "Épaules", rot_cuff: "Épaules", pec_up: "Pectoraux", pec_mid: "Pectoraux",
    biceps_long: "Biceps", biceps_short: "Biceps", brachialis: "Biceps", brachioradialis: "Biceps", forearm: "Avant-bras",
    triceps_long: "Triceps", triceps_latmed: "Triceps", lats: "Dos", teres: "Dos", traps_up: "Dos", traps_mid: "Dos", traps_low: "Dos", erectors: "Dos",
    abs: "Abdos", obliques: "Abdos" };
  window.EX_LIB.forEach(function (a) { var id = "f_" + a[0]; if (EX[id]) return;
    EX[id] = { id: id, name: a[1], en: a[2], cat: a[6] === "etirement" ? "Étirements" : a[6] === "cardio" ? "Cardio" : (G[a[3][0]] || "Jambes"),
      prim: a[3], sec: a[4], focus: a[3].slice(0, 1), note: "", img: a[10] ? a[0] : null, eq: a[5], kind: a[6], mt: a[7], syn: a[8] || [], cues: a[9] || [], lib: true }; });
  if (rerender && typeof render === "function") try { render(); } catch (e) {}
};`;

export function exlibInject(d: ExLibData): string {
  // isolé dans son propre try : une erreur ici ne doit jamais empêcher le reste du pont (écrans natifs) de démarrer
  return `try { if (typeof EX_LIB === 'undefined' && typeof EX === 'object') {
  window.EX_LIB = ${JSON.stringify(d.lib)};
  window.EX_EN = ${JSON.stringify(d.en)};
  window.EX_EQ = ${JSON.stringify(d.eq)};
  ${LOADER}
  window.exLibLoad(true);
} } catch (e) { try { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', msg: 'catalogue : ' + e })); } catch (_) {} }`;
}
