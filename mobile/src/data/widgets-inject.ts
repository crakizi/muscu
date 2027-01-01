// Ce que l'app web donne aux widgets (24/12) : une LECTURE de ce qui existe déjà (programme, séances, journal, frigo, recettes, amis),
// aucun calcul de nutrition nouveau, rien d'écrit. Copie ES5 injectée par le pont (bridge.ts). Chaque partie est à part : si l'une manque
// (app web plus ancienne) ou échoue, les autres restent. Mise en forme : widgets-donnees.ts.
export const widgetsInject = `(function () {
  if (typeof Store === 'undefined' || typeof workouts !== 'function') return;
  var essai = function (f, d) { try { var v = f(); return v === undefined ? d : v; } catch (e) { return d; } };
  var COURSE = /(^|[_ ])(run|running|jogging|course|footing|trail)([_ (]|$)/i; // nos exercices par leur identifiant, les exercices perso par leur nom
  window.widgetsDonnees = function () {
    var auj = todayKey(), W = essai(workouts, []), lw = essai(liveWorkout, null), finis = W.filter(function (w) { return !w.live; });
    var cle = function (w) { return dateKey(new Date(w.start)); }, out = { jour: auj, u: typeof uW === 'function' ? essai(uW, 'kg') : 'kg', mode: typeof appMode === 'function' ? essai(appMode, 'both') : 'both' };
    out.live = lw ? { n: lw.name, t0: lw.start } : null;
    var f = finis.filter(function (w) { return cle(w) === auj; })[0];
    out.fait = f ? { n: f.name, min: f.end > f.start ? Math.round((typeof sxDurMs === 'function' ? sxDurMs(f, f.end) : f.end - f.start) / 6e4) : 0 } : null;
    out.jours = finis.map(cle).filter(function (k, i, L) { return L.indexOf(k) === i; }).slice(0, 800);
    out.prog = essai(function () {
      var P = progCur(), I = progInfo(), nx = progNext(), names = Object.keys(P).filter(function (n) { return (P[n].ex || []).length; }); if (!names.length || !nx) return null;
      var i = Math.max(0, names.indexOf(nx.name)); names = names.slice(i).concat(names.slice(0, i)).slice(0, 7);
      return { days: I.days, rest: nx.rest || 0, seances: names.map(function (n) { return { n: n, nb: P[n].ex.length, min: progSesMin(n) || 0,
        ex: P[n].ex.slice(0, 3).map(function (id) { var s = essai(function () { return suggestion(id, null, n); }, null); var nm = getEx(id).name; return { n: typeof nomTr1 === 'function' ? nomTr1(nm) : nm, mt: mtOf(id), w: s && s.w > 0 ? s.w : 0 }; }) }; }) };
    }, null);
    out.course = essai(function () { var L = [], min = Date.now() - 60 * 864e5;
      finis.forEach(function (w) { if (w.start < min) return; var km = 0, sec = 0;
        (w.ex || []).forEach(function (e) { if (mtOf(e.id) !== 'dist' || !(COURSE.test(e.id) || COURSE.test(getEx(e.id).name || ''))) return; (e.sets || []).forEach(function (s) { km += +s.km || 0; sec += +s.sec || 0; }); });
        if (km > 0) L.push({ j: cle(w), km: km, sec: sec }); });
      return L; }, []);
    out.nutri = out.mode === 'muscu' ? null : essai(function () {
      var t = dayTotals(auj), T = [0, 1, 2].map(function (i) { var k = addDays(auj, i), x = dayTargets(k); return { j: k, kcal: x.kcal, p: x.p, c: x.c, f: x.f, type: x.type || '' }; });
      return { n: (day(auj).entries || []).length, kcal: t.kcal, p: t.p, c: t.c, f: t.f, T: T }; }, null);
    out.frigo = out.mode === 'muscu' ? null : essai(function () { var L = fridgeItems(), fond = function (i) { return typeof fgStaple === 'function' && essai(function () { return fgStaple(i); }, false); }; // à finir vite : jamais le congélateur ni un produit de fond (fgUrgent, frigo.js)
      return { n: L.length, l: L.filter(function (i) { return i.exp && i.zone !== 'congel' && !fond(i); }).sort(function (a, b) { return a.exp < b.exp ? -1 : 1; }).slice(0, 12).map(function (i) { return { n: i.name, e: i.exp }; }) }; }, null);
    out.recettes = out.mode === 'muscu' ? [] : essai(function () { var R = czRemaining();
      return czRecipes().filter(function (r) { return r.per && r.per.kcal > 0 && (typeof pnJuge !== 'function' || pnJuge(r).etat !== 'interdit'); }).map(function (r) { var a = czAvail(r.ings); return { n: r.name, kcal: Math.round(r.per.kcal), p: Math.round(r.per.p || 0), have: a.have, tot: a.n, fit: czFit(r.per, R) }; })
        .sort(function (a, b) { return b.fit + 0.5 * b.have / (b.tot || 1) - a.fit - 0.5 * a.have / (a.tot || 1); }).slice(0, 5); }, []);
    out.amis = typeof amisOn === 'function' && essai(amisOn, false) ? essai(function () { return { n: frFriends().length, l: amisFeed().filter(function (s) { return s.kind === 'workout' && s.created_at && dateKey(new Date(s.created_at)) === auj; }).slice(0, 12)
      .map(function (s) { return { n: String(s.who || '?'), s: String(s.title || 'Séance') }; }) }; }, null) : null;
    return out;
  };
})();`;
