// « Modifier la séance » (bloc Exercices, livraison 4, 30/11) : copie du moteur web (dev/src/program.js setLiveOrder / removeExLive,
// addExToLive qui fait revenir un exercice caché, actions.js finishW qui retire « hidden ») pour une app web publiée plus ancienne.
// Injectée par le pont (bridge.ts) après les autres copies ; ne fait rien si le moteur publié a déjà setLiveOrder.
// Testée dans Node avec un faux moteur : edit-inject.test.ts.
export const editInject = `(function () {
  if (typeof setLiveOrder === 'function') return;
  window.setLiveOrder = function (order) {
    var w = liveWorkout(), n = w ? w.ex.length : -1, seen = {};
    if (!w || !Array.isArray(order) || order.length !== n) return false;
    for (var k = 0; k < n; k++) { var i = order[k]; if (typeof i !== 'number' || i % 1 !== 0 || i < 0 || i >= n || seen[i]) return false; seen[i] = 1; }
    updW(function (o) { o.ex = order.map(function (j) { return o.ex[j]; }); }); if (typeof S !== 'undefined') { S.draft = {}; S.editSet = null; } return true;
  };
  window.removeExLive = function (i) {
    var w = liveWorkout(), e = w && w.ex[i]; if (!e || e.hidden || e.done) return null;
    var hide = (e.sets || []).length > 0;
    if (typeof S !== 'undefined' && S.chrono && typeof chronoIdx === 'function' && chronoIdx(w) === i) { S.chrono = null; clearInterval(window._chr); }
    updW(function (o) { if (hide) o.ex[i].hidden = true; else o.ex.splice(i, 1); }); if (typeof S !== 'undefined') { S.draft = {}; S.editSet = null; }
    return { kind: hide ? 'hide' : 'drop' };
  };
  var add0 = window.addExToLive;
  window.addExToLive = function (id) {
    var w = liveWorkout(), h = w ? w.ex.findIndex(function (e) { return e.id === id && e.hidden; }) : -1;
    if (h < 0) return add0 ? add0(id) : null;
    updW(function (o) { var e = o.ex.splice(h, 1)[0]; delete e.hidden; o.ex.push(e); }); if (typeof S !== 'undefined') { S.draft = {}; S.editSet = null; }
    return liveWorkout().ex.length - 1;
  };
  if (typeof ACT !== 'undefined' && ACT.finishW) {
    var fin0 = ACT.finishW;
    ACT.finishW = function () { updW(function (o) { (o.ex || []).forEach(function (e) { delete e.hidden; }); }); return fin0.apply(ACT, arguments); };
  }
})();`;
