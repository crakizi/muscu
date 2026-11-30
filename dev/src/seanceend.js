// ---------- question de fin de séance (bloc Exercices, livraison 5, option B choisie par Vuthy le 30/11) ----------
// Compare la séance au modèle : ajoutés, retirés, variante ou remplaçant pris (champ « from » de l'entrée), ordre.
// Retiré = caché (« Modifier », avec séries), « Juste le retirer » avec séries (dropped) ou plus dans la séance.
// → { changes, next } (next = la nouvelle liste du modèle si Vuthy répond « Terminer et garder »), ou null si rien n'a changé.
// Copie pour l'app web publiée : mobile/src/data/end-inject.ts (mêmes cas : seance-end.cases.json).
function sessionChanges(tpl, ex) {
  const T = [...new Set(tpl || [])], inT = new Set(T), all = ex || [];
  const vis = all.filter(e => !e.hidden && !e.dropped);
  const fromOf = {}; all.forEach(e => { if (e.from && e.from !== e.id) fromOf[e.id] = e.from; });
  const root = id => { let r = id, n = 0; while (fromOf[r] && !inT.has(r) && n++ < 10) r = fromOf[r]; return r; };
  // les exercices remplacés (variante ou remplaçant prise après leurs séries) sortent de la nouvelle liste
  const gone = new Set(); vis.forEach(e => { let r = e.id, n = 0; while (fromOf[r] && n++ < 10) { r = fromOf[r]; gone.add(r); } });
  const next = [...new Set(vis.map(e => e.id).filter(id => !gone.has(id)))];
  const swaps = next.map(id => [root(id), id]).filter(([r, id]) => r !== id && inT.has(r)).map(([from, id]) => ({ k: "swap", from, id }));
  const swapTo = {}; swaps.forEach(s => { swapTo[s.from] = s.id; });
  const isTo = new Set(swaps.map(s => s.id));
  const adds = next.filter(id => !inT.has(id) && !isTo.has(id)).map(id => ({ k: "add", id }));
  const rms = T.filter(id => !next.includes(id) && !swapTo[id]).map(id => ({ k: "rm", id }));
  const mapped = T.map(id => swapTo[id] || id), mSet = new Set(mapped), nSet = new Set(next);
  const a = mapped.filter(id => nSet.has(id)), b = next.filter(id => mSet.has(id));
  const order = a.some((id, k) => id !== b[k]) ? [{ k: "order" }] : [];
  const changes = [...swaps, ...adds, ...rms, ...order];
  return changes.length ? { changes, next } : null;
}
// lignes de la fenêtre « Terminer la séance ? » (maquette B) : « + Crunch », « − Curl Bayesian », « ⇄ A → B », « Ordre changé »
function changeLines(changes, nameOf) {
  return (changes || []).map(c => c.k === "swap" ? { sym: "⇄", text: `${nameOf(c.from)} → ${nameOf(c.id)}` }
    : c.k === "add" ? { sym: "+", text: nameOf(c.id) } : c.k === "rm" ? { sym: "−", text: nameOf(c.id) } : { sym: "↕", text: "Ordre changé" });
}
