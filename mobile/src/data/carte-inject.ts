// Les gestes de l'écran verrouillé, côté moteur (24/12) : copie ES5 injectée dans la page web par le pont (bridge.ts), testée dans
// carte-inject.test.ts. Elle reçoit les ordres de carte-gestes.ts et répond pour chacun :
//   ok (fait) · deja (déjà joué, rien changé) · fini (séance terminée : rien à régler) · absent (séance introuvable) · attente (données pas prêtes).
// Les numéros joués sont gardés dans la séance elle-même (séries : w.gst, 400 au plus ; réglages − / + et reprise : w.gsr, 40) : la série et son numéro sont écrits ensemble, donc soit
// les deux y sont, soit aucun, et renvoyer un ordre ne compte jamais une série deux fois (même si on l'a retirée depuis).
// L'heure de la série est celle de l'appui. Une séance fermée toute seule entre-temps (5 h) reçoit quand même sa série.
export const carteInject = `(function () {
  if (typeof Store === 'undefined' || typeof liveWorkout !== 'function' || window.carteGestes) return;
  var KOK = ['d', 'f', 'rp', 'my', 'pa', 'tp', 'pt', 'am', 'ng'], cp = function (x) { return JSON.parse(JSON.stringify(x)); };
  var num = function (x) { var v = +x; return isFinite(v) ? v : 0; };
  var serie = function (s) {
    var o = { w: num(s.w), r: num(s.r), rir: s.wu || s.rir == null ? null : s.rir, wu: !!s.wu, t: s.t };
    if (s.sec != null) o.sec = num(s.sec); if (s.km != null) o.km = num(s.km); if (KOK.indexOf(s.k) >= 0) o.k = s.k;
    if (s.rp && s.rp.length > 1 && (s.k === 'rp' || s.k === 'my')) o.rp = s.rp; return o;
  };
  var place = function (ex, i, id) { if (ex[i] && ex[i].id === id) return i; for (var k = 0; k < ex.length; k++) if (ex[k].id === id && !ex[k].hidden && !ex[k].dropped && !ex[k].swapped) return k;
    for (k = 0; k < ex.length; k++) if (ex[k].id === id) return k; return -1; };
  var finPause = function (w, at) { if (!w.paused) return; var p = (w.pauses || []).filter(function (x) { return !x.b; })[0]; if (p) p.b = Math.max(p.a, at); delete w.paused; };
  var ajoute = function (ex, o) {
    var i = place(ex, o.i, o.e); if (i < 0) { ex.push({ id: o.e, sets: [] }); i = ex.length - 1; }
    var e = ex[i]; e.sets = e.sets || []; if (e.sets.some(function (s) { return s.t === o.set.t; })) return null;
    e.sets.push(serie(o.set)); return e;
  };
  // ecrit : change la séance et garde le numéro de l'ordre, en une seule écriture
  var ecrit = function (w, o, fn) {
    var f = function (x) { fn(x); if (o.k === 'log') x.gst = (x.gst || []).concat([o.g]).slice(-400); else x.gsr = (x.gsr || []).concat([o.g]).slice(-40); }, lw = liveWorkout();
    if (lw && lw._id === w._id && typeof updW === 'function') updW(f); else { var c = cp(Store.get(w._id)); f(c); Store.set(w._id, c); }
  };
  var un = function (o) {
    var w = Store.get(o.s); if (!w) return 'absent'; w = Object.assign({ _id: o.s }, w);
    if ((w.gst || []).concat(w.gsr || []).indexOf(o.g) >= 0) return 'deja';
    if (!w.live && o.k !== 'log') return 'fini';
    if (o.k === 'reprise') { if (!w.paused) return 'deja'; ecrit(w, o, function (x) { finPause(x, o.at); }); return 'ok'; }
    if (o.k === 'pend') {
      var i = place(w.ex || [], o.i, o.e); if (i < 0 || (w.ex[i].sets || []).length !== o.n) return 'fini';
      ecrit(w, o, function (x) { x.pendV = 2; x.ex[i].pend = o.pend; }); return 'ok';
    }
    if (o.k !== 'log' || !o.set || !(o.set.t > 0)) return 'fini';
    ecrit(w, o, function (x) {
      x.ex = x.ex || []; var e = ajoute(x.ex, o); if (!e) return; // déjà là : la pause reste aussi
      if (x.live) finPause(x, o.at);
      if (x.live) { if (Array.isArray(o.pend) && e.sets.length === o.n + 1) { x.pendV = 2; e.pend = o.pend; }
        if (typeof S !== 'undefined' && S.draft) { var k = x.ex.indexOf(e), d = S.draft[k] || (S.draft[k] = {}); d.w = o.set.w; d.r = o.set.r; if (o.set.sec != null) d.sec = o.set.sec; if (o.set.km != null) d.km = o.set.km; } }
      else { if (x.autoEx) ajoute(x.autoEx, o); if (x.auto && !x.past && x.end && o.set.t > x.end) x.end = o.set.t; }
    });
    return 'ok';
  };
  window.carteGestes = function (L) {
    return (L || []).map(function (o) { var r; try { r = Store.loaded === false ? 'attente' : un(o); } catch (e) { r = 'attente'; } return { g: o.g, r: r }; });
  };
})();`;
