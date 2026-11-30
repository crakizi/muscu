// Question de fin de séance (bloc Exercices, livraison 5, option B, 30/11) : copie du moteur web pour une app web publiée plus ancienne.
// - règle : copie de dev/src/seanceend.js (sessionChanges, changeLines) — mêmes cas : seance-end.cases.json ;
// - dev/src/program.js : liveChanges, finishLive ; takeVar / takeAlt marquent « from », dropEx « dropped » (ici par enveloppes).
// Injectée par le pont (bridge.ts) après editInject ; ne fait rien si le moteur publié a déjà liveChanges. Testée : end-inject.test.ts.
export const endInject = `(function () {
  if (typeof liveChanges === 'function') return;
  window.sessionChanges = function (tpl, ex) {
    var T = [], inT = {}; (tpl || []).forEach(function (id) { if (!inT[id]) { inT[id] = 1; T.push(id); } });
    var all = ex || [], vis = all.filter(function (e) { return !e.hidden && !e.dropped && !e.swapped; }), fromOf = {};
    all.forEach(function (e) { if (e.from && e.from !== e.id) fromOf[e.id] = e.from; });
    var root = function (id) { var r = id, n = 0; while (fromOf[r] && !inT[r] && n++ < 10) r = fromOf[r]; return r; };
    var next = [], inN = {}; vis.forEach(function (e) { if (!inN[e.id]) { inN[e.id] = 1; next.push(e.id); } });
    var swaps = [], swapTo = {}, isTo = {};
    next.forEach(function (id) { var r = root(id); if (r !== id && inT[r] && !inN[r]) { swaps.push({ k: 'swap', from: r, id: id }); swapTo[r] = id; isTo[id] = 1; } });
    var adds = next.filter(function (id) { return !inT[id] && !isTo[id]; }).map(function (id) { return { k: 'add', id: id }; });
    var rms = T.filter(function (id) { return !inN[id] && !swapTo[id]; }).map(function (id) { return { k: 'rm', id: id }; });
    var mapped = T.map(function (id) { return swapTo[id] || id; }), inM = {}; mapped.forEach(function (id) { inM[id] = 1; });
    var a = mapped.filter(function (id) { return inN[id]; }), b = next.filter(function (id) { return inM[id]; });
    var order = a.some(function (id, k) { return id !== b[k]; }) ? [{ k: 'order' }] : [];
    var changes = swaps.concat(adds, rms, order);
    return changes.length ? { changes: changes, next: next } : null;
  };
  window.changeLines = function (changes, nameOf) {
    return (changes || []).map(function (c) {
      return c.k === 'swap' ? { sym: '⇄', text: nameOf(c.from) + ' → ' + nameOf(c.id) } : c.k === 'add' ? { sym: '+', text: nameOf(c.id) }
        : c.k === 'rm' ? { sym: '−', text: nameOf(c.id) } : { sym: '↕', text: 'Ordre changé' };
    });
  };
  window.liveChanges = function () {
    var w = liveWorkout(); if (!w || w.name === 'Séance libre') return null; var P = program()[w.name]; if (!P || !Array.isArray(P.ex)) return null;
    var cx = typeof customEx === 'function' ? customEx() : {};
    var r = sessionChanges(P.ex, (w.ex || []).filter(function (e) { return !(cx[e.id] && cx[e.id].deleted); })); if (!r) return null;
    r.lines = changeLines(r.changes, function (id) { return getEx(id).name; }); return r;
  };
  window.finishLive = function (keep) {
    var w = liveWorkout(); if (!w) return false; var r = keep ? liveChanges() : null;
    if (r) { var doc = clone(Store.get('program', {})); doc.templates = doc.templates || {}; doc.templates[w.name] = Object.assign({}, program()[w.name], { ex: r.next }); Store.set('program', doc); }
    ACT.finishW(); return true;
  };
  // le remplaçant ou la variante garde d'où il vient (à sa place sans série, juste dessous après des séries)
  var mark = function (i, r, old, of) {
    if (!r || !old || r.id === old) return;
    updW(function (o) { var t = r.added ? o.ex[i + 1] : o.ex[i]; if (t && t.id === r.id && !t.from) t.from = r.added ? old : (of || old); if (r.added && o.ex[i] && o.ex[i].id === old) o.ex[i].swapped = true; });
  };
  ['takeVar', 'takeAlt'].forEach(function (k) {
    var f0 = window[k]; if (typeof f0 !== 'function') return;
    window[k] = function (i) { var w = liveWorkout(), e = w && w.ex[i], old = e && e.id, of = e && e.from; var r = f0.apply(null, arguments); mark(i, r, old, of); return r; };
  });
  var d0 = window.dropEx;
  if (typeof d0 === 'function') window.dropEx = function (i) { var r = d0.apply(null, arguments); if (r && r.kept) updW(function (o) { if (o.ex[i]) o.ex[i].dropped = true; }); return r; };
})();`;
