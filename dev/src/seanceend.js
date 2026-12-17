// ---------- question de fin de séance (bloc Exercices, livraison 5, option B choisie par Vuthy le 30/11) ----------
// Compare la séance au modèle : ajoutés, retirés, variante ou remplaçant pris (champ « from » de l'entrée), ordre.
// Retiré = caché (« Modifier », avec séries), « Juste le retirer » avec séries (dropped) ou plus dans la séance.
// Remplacé après ses séries = « swapped » (marqué au moment du remplacement : un retour à l'exercice d'origine reste visible).
// → { changes, next } (next = la nouvelle liste du modèle si tout est gardé), ou null si rien n'a changé.
// Une case par changement (décision du 06/12, codée le 17/12) : chaque changement a sa clé (chKey) ; applyChanges donne la liste du
// modèle quand une partie seulement est gardée.
// Nombre de séries (o, facultatif) : { plan: { exo: séries écrites dans le programme }, extra: { exo: séries à rattraper },
//   miss: { exo: séries pas cochées }, drop: { exo: drop sets écrits dans le programme }, less: « en moins » permis (marqueur pendV du
//   pont iPhone : il sait dire « skip » ; sans lui, une ligne disparue peut être une série pas faite) } ; « skip » sur l'entrée =
//   séries pas faites, écartées en fin de séance (app iPhone).
//   En plus : faites > prévues ; un drop set ajouté n'est pas une série de plus ; le même exercice fait deux fois, ou fini puis remplacé :
//   chacun compte pour lui. En moins : seulement si une série a été vraiment retirée — une série pas faite, passée ou gardée pour la
//   prochaine fois n'est jamais un changement du programme. Exercice pas fait du tout : rien.
// Copie pour une app web publiée plus ancienne (tout ou rien) : mobile/src/data/end-inject.ts (mêmes cas : seance-end.cases.json).
const chKey = c => c.key || (c.k === "swap" ? `swap:${c.from}:${c.id}` : c.k === "order" ? "order" : `${c.k}:${c.id}`);
function sessionChanges(tpl, ex, o) {
  const T = [...new Set(tpl || [])], inT = new Set(T), all = ex || [];
  const vis = all.filter(e => !e.hidden && !e.dropped && !e.swapped);
  const fromOf = {}; all.forEach(e => { if (e.from && e.from !== e.id) fromOf[e.id] = e.from; });
  const root = id => { let r = id, n = 0; while (fromOf[r] && !inT.has(r) && n++ < 10) r = fromOf[r]; return r; };
  const next = [...new Set(vis.map(e => e.id))], inN = new Set(next);
  // échange « A → B » seulement si A n'est plus dans la séance (sinon B est un ajout)
  const swaps = next.map(id => [root(id), id]).filter(([r, id]) => r !== id && inT.has(r) && !inN.has(r)).map(([from, id]) => ({ k: "swap", from, id }));
  const swapTo = {}; swaps.forEach(s => { swapTo[s.from] = s.id; });
  const isTo = new Set(swaps.map(s => s.id));
  const adds = next.filter(id => !inT.has(id) && !isTo.has(id)).map(id => ({ k: "add", id }));
  const rms = T.filter(id => !next.includes(id) && !swapTo[id]).map(id => ({ k: "rm", id }));
  const mapped = T.map(id => swapTo[id] || id), mSet = new Set(mapped), nSet = new Set(next);
  const a = mapped.filter(id => nSet.has(id)), b = next.filter(id => mSet.has(id));
  const order = a.some((id, k) => id !== b[k]) ? [{ k: "order" }] : [];
  const sets = !o || !o.plan ? [] : T.map(src => { const to = swapTo[src] || src, was = +o.plan[src] || 0; if (!was || !inN.has(to)) return null;
    const L = all.filter(e => !e.hidden && !e.dropped && (e.id === to ? true : e.swapped && root(e.id) === src));
    const work = e => (e.sets || []).filter(s => !s.wu), done = L.reduce((n, e) => n + work(e).length, 0); if (!done) return null;
    const full = e => { const W = work(e), d = W.filter(s => s.k === "d").length; return W.length - d + Math.min(d, +(o.drop || {})[src] || 0); };
    const old = L.filter(e => e.swapped).reduce((n, e) => n + full(e), 0), top = (old >= was ? 0 : old) + Math.max(0, ...L.filter(e => !e.swapped).map(full));
    const x = +((o.extra || {})[to] || (o.extra || {})[src]) || 0, left = (+(o.miss || {})[to] || 0) + L.reduce((n, e) => n + (+e.skip || 0), 0);
    const n = top > was + x ? top - x : o.less && done + left < was ? done + left : was; return n === was ? null : { k: "sets", id: src, to, n, was }; }).filter(Boolean);
  const changes = [...sets, ...swaps, ...adds, ...rms, ...order];
  return changes.length ? { changes, next } : null;
}
// la nouvelle liste du modèle avec seulement les changements gardés (kept : ceux dont la case est cochée) ; tous gardés = r.next
function applyChanges(tpl, r, kept) {
  const T = [...new Set(tpl || [])], at = id => r.next.indexOf(id), to = {}, rm = new Set(); let order = false;
  r.changes.forEach(c => { if (c.k === "swap") to[c.from] = { id: c.id, keep: false }; });
  kept.forEach(c => { if (c.k === "swap") to[c.from].keep = true; else if (c.k === "rm") rm.add(c.id); else if (c.k === "order") order = true; });
  // place de chacun dans la séance (s) ; un exercice retiré aujourd'hui mais gardé au programme n'en a pas : il reste où il était
  let L = T.filter(id => !rm.has(id)).map(id => ({ id: to[id] && to[id].keep ? to[id].id : id, s: at(to[id] ? to[id].id : id) }));
  if (order) { const M = L.filter(x => x.s >= 0).sort((a, b) => a.s - b.s); let k = 0; L = L.map(x => (x.s >= 0 ? M[k++] : x)); }
  // ajouts gardés : juste après l'exercice qui les précède dans la séance (sinon au début)
  kept.filter(c => c.k === "add").map(c => ({ id: c.id, s: at(c.id) })).sort((a, b) => a.s - b.s).forEach(x => {
    for (let s = x.s - 1; s >= 0; s--) { const k = L.findIndex(y => y.s === s); if (k >= 0) { L.splice(k + 1, 0, x); return; } }
    L.unshift(x); });
  return L.map(x => x.id);
}
// changements gardés : true = tous, une liste de clés = les cases cochées, sinon aucun
const keptOf = (r, keep) => (!r || !keep ? [] : keep === true ? r.changes : r.changes.filter(c => keep.includes(chKey(c))));
// lignes de la fenêtre « Terminer la séance ? » (maquette B) : « + Crunch », « − Curl Bayesian », « ⇄ A → B », « Ordre changé », « Curl : 4 séries au lieu de 3 »
function changeLines(changes, nameOf) {
  return (changes || []).map(c => Object.assign({ key: chKey(c) }, c.k === "swap" ? { sym: "⇄", text: `${nameOf(c.from)} → ${nameOf(c.id)}` }
    : c.k === "add" ? { sym: "+", text: nameOf(c.id) } : c.k === "rm" ? { sym: "−", text: nameOf(c.id) }
    : c.k === "sets" ? { sym: "", text: `${nameOf(c.to)} : ${c.n} série${c.n > 1 ? "s" : ""} au lieu de ${c.was}` } : { sym: "↕", text: "Ordre changé" }));
}
