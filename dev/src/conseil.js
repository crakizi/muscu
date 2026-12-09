// ===================== « CONSEILLÉ » ET FENÊTRE REMPLACER (09/12/2026, cahier 2026-12-09-remplacer-conseille-douleurs-design.md § 2-3) =====================
// Règles seules (testées dans Node : testconseil.py) ; les données de l'app sont lues plus bas (replaceView), séparément.
// Critères validés par Vuthy, dans cet ordre : 1 sécurité (une zone douloureuse chargée au-dessus du seuil → jamais conseillé,
// section ⚠ en bas) · 2 mêmes muscles · 3 sa salle (déjà filtré) · 4 déjà fait · 5 niveau / facilité · 6 popularité · 7 ses choix (masqués exclus).
// Candidat : { id, sim (exSimilarity), art { zone: 1-3 }, guided (machine, poulie), done, niv 1-3 (difficulté), pop 0 essentiel · 1 courant · 2 spécialisé }
// ctx : { pains, level 1 débutant · 2 intermédiaire · 3 confirmé, from: { art } (l'exercice remplacé) }
function rankAlts(cands, ctx) {
  const P = (ctx && ctx.pains) || [], lvl = (ctx && ctx.level) || 2, fromArt = (ctx && ctx.from && ctx.from.art) || {};
  const all = (cands || []).map(c => Object.assign({}, c, { risk: riskZones(c.art || {}, P), why: null }));
  const risky = all.filter(c => c.risk.length).sort((a, b) => b.sim - a.sim);
  const safe = all.filter(c => !c.risk.length), top = safe.reduce((m, c) => Math.max(m, c.sim), 0);
  // « mêmes muscles » par paliers (sinon la similarité, presque jamais à égalité, déciderait de tout et les critères suivants ne serviraient à rien)
  const tier = c => (c.sim >= top * 0.75 ? 0 : c.sim >= top * 0.5 ? 1 : 2);
  // niveau : un exercice plus dur que son niveau passe derrière ; débutant : les exercices guidés d'abord ; confirmé : poids libres aussi bien placés
  const fit = c => ((c.niv || 1) > lvl ? 1 : 0) + (lvl === 1 && !c.guided ? 1 : 0);
  const key = c => [tier(c), c.done ? 0 : 1, fit(c), c.pop == null ? 1 : c.pop, -c.sim];
  const cmp = (a, b) => { const A = key(a), B = key(b); for (let k = 0; k < A.length; k++) if (A[k] !== B[k]) return A[k] - B[k]; return 0; };
  const list = safe.sort(cmp), best = list[0] || null;
  if (best) best.why = altWhy(best, P, lvl, fromArt);
  return { list, risky, best };
}
// la raison sous le badge : le critère qui le fait gagner, en quelques mots
function altWhy(b, P, lvl, fromArt) {
  const soft = P.filter(p => p.zone !== "autre" && (fromArt[p.zone] || 0) > ((b.art || {})[p.zone] || 0))
    .sort((p, q) => ((fromArt[q.zone] || 0) - ((b.art || {})[q.zone] || 0)) - ((fromArt[p.zone] || 0) - ((b.art || {})[p.zone] || 0)))[0];
  if (soft) return "doux pour " + painZone(soft.zone).le;
  if (b.done) return "tu l'as déjà fait";
  if (lvl === 1 && b.guided) return "guidé, idéal pour débuter";
  if (b.pop === 0) return "le plus courant";
  return null;
}
// poids de départ d'un exercice jamais fait, d'après le dernier poids de l'exercice remplacé et le changement de matériel
// (haltères : par main) ; 10 % de marge ; null si on ne peut pas savoir. À valider par Vuthy.
const EQ_FACTOR = { barre: 1, smith: 0.9, machine: 1, poulie: 0.6, halteres: 0.4, kettlebell: 0.4 };
function startGuess(fromTop, fromEq, toEq, step) {
  const a = EQ_FACTOR[fromEq], b = EQ_FACTOR[toEq]; if (!(fromTop > 0) || !a || !b) return null;
  const st = step > 0 ? step : (toEq === "halteres" || toEq === "kettlebell" ? 2 : 2.5);
  return Math.max(st, Math.floor((fromTop * b / a * 0.9) / st + 1e-9) * st);
}
// la ligne grise sous le nom : « ta dernière fois : 2 × 36 kg × 8 », « jamais fait · on part à 60 kg », « poids du corps », « jamais fait »
// last = { n (séries au meilleur poids), txt (« 36 kg × 8 ») } | null
function altLineText(last, guess, bodyOnly) {
  if (last && last.txt) return "ta dernière fois : " + (last.n > 1 ? `${last.n} × ` : "") + last.txt;
  if (guess != null) return `jamais fait · on part à ${String(guess).replace(".", ",")} kg`;
  return bodyOnly ? "poids du corps" : "jamais fait";
}
