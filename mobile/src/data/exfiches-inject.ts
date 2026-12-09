// Fiches complètes du catalogue d'exercices (09/12/2026) pour le moteur web de l'app : description, astuces, erreurs,
// synonymes, alternatives, variantes, popularité, catégorie. Tant que l'app web publiée ne les a pas, le pont les injecte
// (src/data/exfiches.json, généré par dev/tools/exlib.py) avec le même chargeur que dev/src/exfiches.js :
// ajoutées dans EX[id].fiche, jamais à la place de ce qui existe.
export type ExFichesData = Record<string, unknown[]>;

const LOADER = `window.exFicheLoad = function () {
  var F = window.EX_FICHE || {}; Object.keys(F).forEach(function (k) { var x = EX[k], a = F[k]; if (!x || x.fiche) return;
    x.fiche = { desc: a[0], tips: a[1], errs: a[2], syn: a[3], alts: a[4], vars: a[5], type: a[6], uni: !!a[7], nom: a[11] || '' };
    x.pop = a[8]; x.popNiv = a[9]; x.rub = a[10];
    var s = x.syn || []; a[3].forEach(function (w) { if (s.indexOf(w) < 0) s = s.concat([w]); }); x.syn = s; });
};
// fiche d'un exercice, y compris d'une variante pas encore créée (clé « v_… » : elle n'existe dans EX qu'une fois choisie)
window.exFicheOf = function (id) { var x = EX[id], a = (window.EX_FICHE || {})[id];
  if (x && x.fiche) return x.fiche; if (!a) return null;
  return { desc: a[0], tips: a[1], errs: a[2], syn: a[3], alts: a[4], vars: a[5], type: a[6], uni: !!a[7], pop: a[8], popNiv: a[9], rub: a[10], nom: a[11] || '' }; };`;

export function exfichesInject(d: ExFichesData): string {
  // isolé dans son propre try, comme le catalogue : une erreur ici n'empêche jamais le reste du pont de démarrer
  return `try { if (typeof EX_FICHE === 'undefined' && typeof EX === 'object') {
  window.EX_FICHE = ${JSON.stringify(d)};
  ${LOADER}
  window.exFicheLoad();
} } catch (e) { try { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', msg: 'fiches : ' + e })); } catch (_) {} }`;
}
