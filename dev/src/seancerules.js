// ---------- Séance avancée : règles pures (bloc 2, livraison C, 01/12) — sans écran ni données, testées dans testseance2.py (Node) ----------
// Pause (option B + D choisie par Vuthy le 01/12) : w.pauses = [{ a, b }] (b absent = en pause), w.paused = début de la pause en cours,
// w.cut = minutes enlevées par « Corriger la durée » (en ms). Supersets : w.ex[i].ss = lettre du groupe. Séries prévues : séance du programme.
const sxLastSet = w => { let t = 0; (w.ex || []).forEach(e => (e.sets || []).forEach(s => { if (s.t > t) t = s.t; })); return t; };
// temps en pause jusqu'à « now » (une pause en cours compte jusqu'à now)
function sxPausedMs(w, now) { return (w.pauses || []).reduce((t, p) => t + Math.max(0, Math.min(p.b || now, now) - p.a), 0); }
// durée réelle : de début à fin (ou maintenant), moins les pauses et la correction
function sxDurMs(w, now) { const end = w.end || now; return Math.max(0, end - w.start - sxPausedMs(w, end) - (w.cut || 0)); }
// dernière activité : début, dernière série, fin de la dernière pause ou réouverture (« Annuler » après une fermeture automatique)
function sxLastAct(w) { return Math.max(w.start || 0, sxLastSet(w), w.touch || 0, ...(w.pauses || []).map(p => p.b || 0)); }
// pour la proposition de pause : seulement les séries et les reprises (une note ou une modification ne rouvre pas le même trou)
function sxActAsk(w) { return Math.max(w.start || 0, sxLastSet(w), ...(w.pauses || []).map(p => p.b || 0)); }
// D : après 15 min sans série (et sans pause), une seule proposition par trou → { since, min } ou null
function sxPauseAsk(w, now, mins) {
  if (!w || !w.live || w.paused) return null; const since = sxActAsk(w), gap = now - since;
  if (gap < (mins || 15) * 60000 || (w.askOff && w.askOff >= since)) return null; /* « Je continue » tient pour tout le trou */ return { since, min: Math.floor(gap / 60000) };
}
// séance oubliée : fermée après N heures sans activité (décision du 29/11 : 5 h ; 0 = jamais) → l'heure de la dernière activité, ou null
function sxAutoClose(w, now, hours) { if (!w || !w.live || !(hours > 0)) return null; const last = sxLastAct(w); return now - last >= hours * 36e5 ? last : null; }
// supersets : on enchaîne les exercices du groupe ; le repos se lance après le DERNIER du groupe (ordre de la séance)
function sxRestAfter(ex, i) {
  const e = ex[i]; if (!e || !e.ss) return true;
  const g = ex.map((x, k) => [x, k]).filter(([x, k]) => x.ss === e.ss && !x.hidden && !x.dropped && !x.swapped && (!x.done || k === i)); // un membre « Fini » ne bloque pas le repos
  return !g.length || g[g.length - 1][1] === i;
}
function sxNextInGroup(ex, i) { const e = ex[i]; if (!e || !e.ss) return null; for (let k = i + 1; k < ex.length; k++) { const x = ex[k]; if (x.ss === e.ss && !x.hidden && !x.dropped && !x.swapped && !x.done) return k; } return null; }
// lier deux exercices : même lettre (celle de l'un d'eux, sinon la première libre)
function sxLink(ex, i, j) {
  const used = new Set(ex.map(x => x.ss).filter(Boolean)), g = ex[i].ss || ex[j].ss || "ABCDEFGHIJ".split("").find(l => !used.has(l));
  if (ex[i].ss && ex[j].ss && ex[i].ss !== ex[j].ss) { const old = ex[j].ss; ex.forEach(x => { if (x.ss === old) x.ss = g; }); }
  ex[i].ss = g; ex[j].ss = g; return g;
}
function sxUnlink(ex, i) { const g = ex[i].ss; delete ex[i].ss; const rest = ex.filter(x => x.ss === g); if (rest.length === 1) delete rest[0].ss; }
// supersets d'une séance → { exId: lettre } (pour le modèle) et lignes de la question de fin
function sxMap(ex) { const o = {}, n = {}; (ex || []).forEach(x => { if (x.ss && !x.hidden && !x.dropped && !x.swapped) { o[x.id] = x.ss; n[x.ss] = (n[x.ss] || 0) + 1; } }); Object.keys(o).forEach(id => { if (n[o[id]] < 2) delete o[id]; }); return o; }
// supersets du modèle : seulement les exercices encore dans la séance, et jamais un groupe d'un seul exercice
function sxTplSS(t) { const o = {}, n = {}, ex = (t && t.ex) || []; Object.keys((t && t.ss) || {}).forEach(id => { if (ex.includes(id)) { o[id] = t.ss[id]; n[o[id]] = (n[o[id]] || 0) + 1; } }); Object.keys(o).forEach(id => { if (n[o[id]] < 2) delete o[id]; }); return o; }
function sxGroups(map) { const g = {}; Object.keys(map || {}).forEach(id => { (g[map[id]] = g[map[id]] || []).push(id); }); return Object.values(g).filter(l => l.length > 1).map(l => l.slice().sort().join("+")).sort(); }
function sxDiff(tplMap, liveMap, nameOf) {
  const a = sxGroups(tplMap), b = sxGroups(liveMap), out = [];
  b.filter(x => !a.includes(x)).forEach(x => out.push({ sym: "⛓", text: "Superset : " + x.split("+").map(nameOf).join(" + ") }));
  a.filter(x => !b.includes(x)).forEach(x => out.push({ sym: "⛓", text: "Superset retiré : " + x.split("+").map(nameOf).join(" + ") }));
  return out;
}
// séries prévues pas cochées : prévu (séance du programme, + séries à rattraper) − séries faites, exercices encore dans la séance
function sxUnchecked(ex, planOf) {
  const out = [];
  (ex || []).forEach((e, i) => { if (e.hidden || e.dropped || e.swapped) return; const p = planOf(e.id); if (!(p > 0)) return;
    const done = (e.sets || []).filter(s => !s.wu).length; if (done < p) out.push({ i, id: e.id, miss: p - done }); });
  return out;
}
