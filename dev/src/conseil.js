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
// poids de départ d'un exercice jamais fait (règles de Vuthy, 10/12) : on part du poids des séries de travail de la dernière
// séance de l'exercice remplacé, converti par matériel (haltères, kettlebell, poulie à une poignée par main : par main), puis
// 10 % de marge — 20 % dès qu'une machine ou une poulie est en jeu (le chiffre dépend de chaque machine) ; arrondi vers le bas.
// null si on ne peut pas savoir : matériel inconnu, ou d'une machine / poulie vers plus lourd (rien ne dit que ça se compare).
const EQ_FACTOR = { barre: 1, smith: 0.9, machine: 1, poulie: 0.6, poulie1: 0.4, halteres: 0.4, kettlebell: 0.4 };
const EQ_LOOSE = { machine: 1, poulie: 1, poulie1: 1 }, EQ_HAND = { poulie1: 1, halteres: 1, kettlebell: 1 };
function startGuess(fromTop, fromEq, toEq, step) {
  const a = EQ_FACTOR[fromEq], b = EQ_FACTOR[toEq]; if (!(fromTop > 0) || !a || !b) return null;
  if (EQ_LOOSE[fromEq] && b > a) return null;
  const st = step > 0 ? step : (toEq === "halteres" || toEq === "kettlebell" ? 2 : 2.5);
  const ratio = !EQ_HAND[fromEq] && EQ_HAND[toEq] ? Math.min(b / a, 0.5) : b / a; // à deux mains → par main : jamais plus de la moitié
  return Math.max(st, Math.floor((fromTop * ratio * (EQ_LOOSE[fromEq] || EQ_LOOSE[toEq] ? 0.8 : 0.9)) / st + 1e-9) * st);
}
// la ligne grise sous le nom : « ta dernière fois : 2 × 36 kg × 8 », « jamais fait · on part à environ 60 kg », « poids du corps », « jamais fait »
// last = { n (séries au meilleur poids), txt (« 36 kg × 8 ») } | null
function altLineText(last, guess, bodyOnly) {
  if (last && last.txt) return "ta dernière fois : " + (last.n > 1 ? `${last.n} × ` : "") + last.txt;
  if (guess != null) return `jamais fait · on part à environ ${mLb() ? uWTxt(uWSnap(guess)) : `${String(guess).replace(".", ",")} kg`}`;
  return bodyOnly ? "poids du corps" : "jamais fait";
}

// ---------- données de la fenêtre Remplacer (C6) : web (remplacer.js) et iPhone (pont, « replaceView ») ----------
// matériel précis (Smith d'après le nom) ; guidé = machine, poulie, Smith
const eqKeyOf = id => { const x = exAny(id), n = x.name || ""; if (/smith/i.test(n)) return "smith"; if (/kettlebell/i.test(n)) return "kettlebell";
  return x.eq || ((typeof EX_EQ !== "undefined" && EX_EQ[id]) || "autre"); };
const GUIDED_EQ = { machine: 1, poulie: 1, smith: 1 };
// dernière fois : séries de travail au meilleur poids → { n, txt « 36 kg × 8 » }, ou null ; + le poids le plus haut
function altLast(id) {
  const h = typeof exerciseHistory === "function" ? exerciseHistory(id) : []; if (!h.length) return null;
  const sets = (h[0].sets || []).filter(s => !s.wu); if (!sets.length) return null; const mt = typeof mtOf === "function" ? mtOf(id) : "wr";
  const top = Math.max(...sets.map(s => +s.w || 0)), at = sets.filter(s => (+s.w || 0) === top), best = at.reduce((a, s) => ((+s.r || 0) > (+a.r || 0) ? s : a), at[0]);
  return { n: at.length, txt: fmtSet(best, mt), top: mt === "wr" ? top : null };
}
// matériel pour le calcul : la poulie avec une poignée par main (un bras à la fois, deux poulies, développés et écartés) se lit par main
const CABLE_HAND = /unilat|un bras|une main|vis-à-vis|crois|deux bras|double|développé|écarté/i;
// une variante pas encore créée (« Câble derrière le dos ») n'a ni fiche ni nom parlant : elle se lit comme son exercice de départ à la poulie
const loadKeyOf = id => { const k = eqKeyOf(id); if (k !== "poulie") return k;
  const hand = x => { const f = typeof exFicheOf === "function" ? exFicheOf(x) : null; return !!((f && f.uni) || CABLE_HAND.test((getEx(x).name || "") + " " + ((f && f.nom) || ""))); };
  const r = moveRoot(id); return hand(id) || (r !== id && eqKeyOf(r) === "poulie" && hand(r)) ? "poulie1" : "poulie"; };
const eqBase = k => (k === "poulie1" ? "poulie" : k);
// même mouvement = une variante de la fiche (même famille du catalogue) ou une variante du même exercice de départ
const moveRoot = id => { const x = getEx(id); if (x.parent && EX_DB[x.parent]) return x.parent;
  return (!EX[id] && /^v_/.test(id) && Object.keys(EX_DB).find(r => id.startsWith("v_" + r + "_"))) || id; };
function sameMove(a, b) {
  if (!a || !b || a === b) return false; const ra = moveRoot(a), rb = moveRoot(b); if (ra === rb) return true;
  const F = typeof exFicheOf === "function" ? exFicheOf : () => null, fam = id => getEx(id).fam || "";
  const link = (x, y) => { const f = F(x); return !!(f && (f.vars || []).includes(y)); };
  // l'exercice lui-même ou son exercice de départ (une variante pas encore prise n'a ni famille ni fiche à elle)
  return [a, ra].some(x => [b, rb].some(y => x !== y && ((fam(x) && fam(x) === fam(y)) || link(x, y) || link(y, x))));
}
// poids des séries de travail de la dernière séance : la plus lourde, sans l'échauffement ni les séries de 1 à 3 répétitions (pas un record)
function workTop(id) {
  const h = typeof exerciseHistory === "function" ? exerciseHistory(id) : []; if (!h.length || (typeof mtOf === "function" ? mtOf(id) : "wr") !== "wr") return null;
  const ws = (h[0].sets || []).filter(s => !s.wu).map(s => (typeof mRecView === "function" ? mRecView(s) : s)).filter(s => s && (+s.r || 0) >= 4).map(s => +s.w || 0).filter(n => n > 0); // sans négatives ni partielles (vue record, relecture du 20/12)
  return ws.length ? Math.max(...ws) : null;
}
// l'exercice remplacé, pour la ligne grise de ses remplaçants
const altFrom = id => ({ id, top: workTop(id), eq: loadKeyOf(id) });
// poids de départ du remplaçant id, jamais fait, quand il prend la place de l'exercice from (altFrom) : seulement pour le même
// mouvement avec un autre matériel, noté en poids × reps ; sinon null (« jamais fait », à lui de trouver la charge)
function startFor(id, from) {
  if (!from || !from.id || altLast(id) || exAny(id).eq === "corps" || (typeof mtOf === "function" && mtOf(id) !== "wr")) return null;
  const to = loadKeyOf(id); return eqBase(from.eq) !== eqBase(to) && sameMove(from.id, id) ? startGuess(from.top, from.eq, to) : null;
}
// déjà fait : seulement ce qu'il a vraiment fait ; jamais fait : « on part à environ … » s'il y a un poids de départ
function altLine(id, from) {
  const last = altLast(id); if (last) return altLineText(last, null);
  return altLineText(null, startFor(id, from), exAny(id).eq === "corps");
}
// « Prendre » (fenêtre Remplacer, variantes de la fiche) : le poids de départ à pré-remplir dans la 1re série, modifiable (Vuthy, 10/12).
// e = la ligne de la séance qu'on remplace ; si son exercice n'a jamais été fait (deux échanges de suite), on part de celui d'origine
function liveStart(e, id) {
  if (!e || !id) return null; const src = workTop(e.id) != null || !e.from ? e.id : e.from;
  return startFor(id, altFrom(src));
}
// Récents / Tous : la ligne seulement si elle apprend quelque chose (« ta dernière fois… », « on part à environ… ») ; sinon muscle · matériel
// variante jamais faite déjà dans la séance (programme, « Ajouter un exercice » ; pas « Prendre ») : mêmes règles, à partir de la variante
// du même mouvement faite le plus récemment (Vuthy, 10/12 : « Oui, mêmes règles »)
function seanceStart(id) {
  if (!id || altLast(id)) return null; const seen = new Set(); let src = null;
  for (const w of typeof workouts === "function" ? workouts() : []) {
    for (const e of w.ex || []) { if (seen.has(e.id) || !(e.sets || []).length) continue; seen.add(e.id); if (sameMove(e.id, id)) { src = e.id; break; } }
    if (src) break;
  }
  return src ? startFor(id, altFrom(src)) : null;
}
// poids de départ d'une ligne de la séance : celui noté par « Prendre » ; une ligne venue d'un échange sans chiffre reste sans chiffre
// (l'autre mouvement, ou d'une machine vers plus lourd : « jamais fait », on laisse trouver la charge)
const lineStart = e => (!e ? null : e.start > 0 ? e.start : e.from ? null : seanceStart(e.id));
const altHint = (id, from) => { const t = altLine(id, from); return /^ta dernière fois|on part à/.test(t) ? t : ""; };
// zones que l'exercice charge (pastilles de « J'ai mal à… », la plus chargée d'abord)
const artZones = art => Object.keys(art).sort((a, b) => art[b] - art[a]);
// réel identifiant d'un exercice à prendre : une variante pas encore prise est créée (comme « Ajouter un exercice »)
function realExId(id) {
  if (EX[id] || customEx()[id]) return customEx()[id]?.deleted ? null : id;
  const root = /^v_/.test(id) ? Object.keys(EX_DB).find(r => id.startsWith("v_" + r + "_")) : null; return root ? ensureVariant(root, id) : null;
}
// candidats classés pour remplacer l'exercice id (hors ceux de la liste exclude) : { list, risky, best }
// out = true : ceux qui ne sont pas dans sa salle (les 60 plus proches, bien assez pour en montrer 8)
// lieu (« Ma salle », 11/12) : le lieu du jour pour la séance en cours ; sans lui, le lieu habituel
function rankFor(id, exclude, out, lieu) {
  const stats = exUseStats(), P = pains(), lvl = userLevel(), ids = replacementsFor(id, exclude || [], !!out, lieu, true);
  // variante pas encore prise sans fiche à elle : la charge des articulations de son exercice de départ (jamais « sans risque » par défaut)
  const cand = k => { const x = exAny(k), f = typeof exFicheOf === "function" ? exFicheOf(k) : null, F = (typeof window !== "undefined" && window.EX_FICHE) || {};
    return { id: k, sim: exSimilarity(id, k), art: x.stub && !F[k] ? artOf(x.parent) : artOf(k), guided: !!GUIDED_EQ[eqKeyOf(k)], done: !!stats[k], niv: +x.niv || 1, pop: x.popNiv ?? (f && f.popNiv) ?? (x.lib ? 2 : 1) }; }; // exercice du catalogue sans fiche : après les « courants »
  // nos exercices, ceux de la personne et ceux qu'elle a déjà faits : classés comme avant, en tête ; le reste du catalogue ensuite
  // (les 60 plus proches, bien assez pour en montrer 8), classé avec les mêmes règles
  const connu = k => !exAny(k).lib || !!stats[k], ctx = { pains: P, level: lvl, from: { art: artOf(id) } };
  const a = rankAlts(ids.filter(connu).map(cand), ctx), b = rankAlts(ids.filter(k => !connu(k)).slice(0, 60).map(cand), ctx);
  if (a.best && b.best) b.best.why = null;
  // section ⚠ « Peuvent charger … » : seulement nos exercices et ceux qu'elle connaît, comme avant ; du reste du catalogue on ne garde
  // que ce qui ménage ses douleurs (comme pour « Tout afficher »), sinon la section se remplit d'exercices éloignés (squat → arrachés)
  return { list: a.list.concat(b.list), risky: a.risky, best: a.best || b.best };
}
// i = place dans la séance en cours → tout ce que la fenêtre affiche (sauf Récents / Tous, cherchés à part)
// all (« Tout afficher », option B choisie par Vuthy le 10/12 ; idée d'Alpha Progression, « 64 similaires · Tout afficher ») : en plus,
// out = jusqu'à 8 exercices proches hors de sa salle, classés avec les mêmes règles, marqués « pas dans ta salle » ; seulement ceux qui
// ménagent ses douleurs (pas de 2e section ⚠). « conseillé » reste au meilleur de sa salle ; si sa salle n'a rien, au meilleur de ceux-là.
function replaceView(i, all) {
  const w = liveWorkout(), e = w && w.ex[i]; if (!e) return null; const cur = e.id, x = getEx(cur), P = pains();
  const L = lieuDuJour(), T = lieuTxt(L), inW = w.ex.map(q => q.id), from = altFrom(cur), r = rankFor(cur, inW, false, L), o = all ? rankFor(cur, inW, true, L) : null, bestOut = o && !r.best ? o.best : null;
  r.risky = r.risky.slice(0, 8); // avec les variantes pas encore prises, la section ⚠ garde les 8 plus proches
  // nom : celui de la fiche du catalogue pour une variante (« Développé couché (Smith machine) », pas « Smith »)
  const nom = id => { const y = exAny(id), f = y.parent && typeof exFicheOf === "function" ? exFicheOf(id) : null; return (f && f.nom) || y.name; };
  const row = c => ({ id: c.id, name: nom(c.id), img: exImgOf(c.id), line: altLine(c.id, from), why: c === r.best ? (c.why || "") : null, risk: c.risk[0] || null });
  const rowOut = c => ({ id: c.id, name: nom(c.id), img: exImgOf(c.id), line: [altLine(c.id, from), T.hors].filter(Boolean).join(" · "), why: c === bestOut ? (c.why || "") : null, risk: null, out: true });
  const zones = [...new Set(r.risky.flatMap(c => c.risk))];
  // lot E (cahier § 8.6) : la ligne à décocher = le besoin coché le plus précis de l'exercice qu'on remplace (la machine d'abord)
  const lg = exLigneCochee(cur, L), gymN = Math.min(r.list.length, 8) + r.risky.length;
  const dec = lg ? { id: lg.id, nom: lg.nom, q: lg.onglet === "materiel" ? "Pas ce matériel ici ?" : "Pas cette machine ici ?", t: `Décoche « ${lg.nom} » ${T.dans}.` } : null;
  return { i, id: cur, name: x.name, img: exImgOf(cur), sets: (e.sets || []).length, agreed: painsAgreed(), lieu: L, dec,
    // les mots du lieu du jour (lot D), les mêmes sur le web et l'iPhone
    txt: { bar: gymN ? T.n(gymN) : T.zero, seul: T.seul, vide: `Aucun autre exercice ${T.vide} pour ces muscles` },
    pains: P.filter(p => p.zone !== "autre").map(p => ({ zone: p.zone, one: painZone(p.zone).one, ton: painZone(p.zone).ton, level: p.level })),
    hurt: artZones(artOf(cur)).map(z => ({ zone: z, pill: painCap(painZone(z).one) })),
    gym: gymN, all: !!all, out: o ? o.list.slice(0, 8).map(rowOut) : [],
    sug: r.list.slice(0, 8).map(row), risky: r.risky.map(row), riskTitle: zones.length ? "Peuvent charger " + zones.map(z => painZone(z).ton).join(" et ") : "" };
}
// Récents / Tous : risque de chaque exercice listé (seulement s'il y a des douleurs) → { id: zone }
function riskMap(ids) { const P = pains(); if (!P.length) return {}; const out = {}; (ids || []).forEach(id => { const z = riskZones(artOf(id), P)[0]; if (z) out[id] = z; }); return out; }
// « Prendre » : variante créée au besoin, puis la règle du 29/11 (takeAlt : avec des séries, l'ancien passe terminé et le nouveau s'ajoute dessous)
function replaceTake(i, id) { const real = realExId(id); return real ? takeAlt(i, real, false) : null; }
// C7 « Ne plus me le proposer » : masqué (Profil › Exercices masqués) et retiré de la séance (ses séries restent, terminé)
// banEx met un remplaçant à sa place dans les programmes, celui de la séance en cours compris : on le note (w.subs) pour que la
// question de fin de séance compare au programme du début (« − Développé couché », pas « − <le remplaçant> » jamais fait)
function hideLive(i) { const w = liveWorkout(), e = w && w.ex[i]; if (!e) return null;
  const before = (program()[w.name] || {}).ex || [], old = e.id, r = dropEx(i, true), after = (program()[w.name] || {}).ex || [];
  const subs = after.filter(id => !before.includes(id));
  if (subs.length) updW(o => { o.subs = Object.assign({}, o.subs || {}); subs.forEach(id => { o.subs[id] = old; }); });
  return r; }
// « On évite / On privilégie » pour une douleur (Mes douleurs › ⋯) : exercices de tes programmes et des 30 derniers jours qui
// chargent la zone au-dessus du seuil, et leur remplaçant conseillé ; 3 au plus chacun
function painAvoidPrefer(zone) {
  const p = pains().find(q => q.zone === zone); if (!p || zone === "autre") return { avoid: [], prefer: [] };
  const since = Date.now() - 30 * 86400000, ids = new Set(Object.values(program()).flatMap(t => t.ex || []));
  workouts().forEach(w => { if ((w.start || 0) >= since) (w.ex || []).forEach(e => { if ((e.sets || []).length) ids.add(e.id); }); });
  const avoid = [...ids].filter(id => !customEx()[id]?.deleted && riskZones(artOf(id), [p]).length), prefer = [];
  avoid.forEach(id => { const b = rankFor(id, []).best; if (b && !prefer.includes(b.id) && !avoid.includes(b.id)) prefer.push(b.id); });
  return { avoid: avoid.slice(0, 3).map(id => getEx(id).name), prefer: prefer.slice(0, 3).map(id => getEx(id).name) };
}

// ---------- § 4.7 création d'un programme : « On tient compte de : épaule (moyenne) » ----------
// chaque exercice qui peut charger une douleur prend son remplaçant conseillé (critères du § 3 : le 1er sans risque de la salle) ;
// sans remplaçant sans risque, il reste (la séance le signale par la ligne ⚠). Séances { nom: { ex: [...] } } ;
// apply = les modifie (ses réglages suivent le remplaçant, comme progClean). Renvoie [{ from, to }].
function painSwaps(sessions, apply) {
  const out = []; if (!pains().length) return out;
  Object.keys(sessions || {}).forEach(n => { const t = sessions[n]; if (!t || !Array.isArray(t.ex)) return;
    t.ex.slice().forEach(id => { if (!exRisk(id)) return; const b = rankFor(id, t.ex).best; if (!b || t.ex.includes(b.id)) return;
      const to = apply ? realExId(b.id) : b.id; if (!to) return; out.push({ from: id, to });
      if (apply) { t.ex[t.ex.indexOf(id)] = to; if (typeof tplCarry === "function") tplCarry(t, id, to); } }); });
  return out;
}
// le générateur (jours { name, ex: [{ id, sets }] }) : mêmes échanges, notés dans gen.pain pour la carte
function genPainFix(gen) {
  const out = []; if (!gen || !pains().length) return out;
  gen.days.forEach(d => { const ids = d.ex.map(e => e.id);
    d.ex.forEach(e => { if (!exRisk(e.id)) return; const b = rankFor(e.id, ids).best; if (!b || ids.includes(b.id)) return;
      out.push({ from: e.id, to: b.id }); ids.push(b.id); e.id = b.id; }); });
  gen.pain = out; return out;
}
// la carte ambre (une seule) : les douleurs, puis 3 échanges au plus et « +N » ; « Modifier » → Profil › Mes douleurs
function painCardHTML(swaps) {
  const P = pains().filter(p => p.zone !== "autre"); if (!P.length) return "";
  const seen = new Set(), L = (swaps || []).filter(s => { const k = s.from + ">" + s.to; if (seen.has(k)) return false; seen.add(k); return true; });
  return `<div class="card pncard"><div class="row between" style="gap:8px;align-items:flex-start"><div class="sm b">🩹 On tient compte de : ${P.map(p => esc(painZone(p.zone).one + " (" + PAIN_LEVELS[p.level] + ")")).join(", ")}</div><button class="linkbtn sm" data-act="painsOpen">Modifier</button></div>
    ${L.length ? `<div class="xs pnswaps">${L.slice(0, 3).map(s => `<div>${esc(getEx(s.from).name)} → <b>${esc(getEx(s.to).name)}</b></div>`).join("")}${L.length > 3 ? `<div class="mut">+${L.length - 3}</div>` : ""}</div>`
      : `<div class="xs mut" style="margin-top:4px">Aucun exercice à changer.</div>`}</div>`;
}
