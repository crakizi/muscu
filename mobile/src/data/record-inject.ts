// Records de la séance iPhone (bloc 3, maquette corrigée du 03/12 au soir) : maxima des séries d'avant, calculés dans la page web
// par le pont (bridge.ts) puis envoyés à l'écran Séance natif (LiveEx.prior). Copie ES5 de recordPrior (measure.ts et
// dev/src/measure.js) : ne dépend pas de la version de l'app web publiée. Mêmes cas : measure.cases.json (testée : record-inject.test.ts).
export const recordPriorJs = `function (sets) {
  var p = { nR: 0, maxW: 0, maxR: 0, maxVol: 0, minAid: null, maxSec: 0, maxKm: 0 };
  (sets || []).forEach(function (s) { if (!s.wu && (s.k === 'pt' || s.k === 'ng')) return; // types de série (18/12) : comme recView (measure.ts)
    var w = +s.w || 0, r = s.rp && s.rp.length > 1 ? Math.max.apply(null, s.rp.map(function (x) { return +x || 0; })) : +s.r || 0;
    if (r > 0) { p.nR++; p.maxW = Math.max(p.maxW, w); p.maxR = Math.max(p.maxR, r); p.maxVol = Math.max(p.maxVol, w * r); p.minAid = p.minAid == null ? w : Math.min(p.minAid, w); }
    p.maxSec = Math.max(p.maxSec, +s.sec || 0); p.maxKm = Math.max(p.maxKm, +s.km || 0); });
  return p;
}`;
