// ===================== PROGRAMMES, REMPLACEMENTS, SÉANCE FANTÔME =====================
// exercices faisables dans TA salle : depuis le 11/12 (« Ma salle », salle.js), ceux dont le matériel est coché dans le lieu — plus les machines
// de la salle 3D. Ancien nom gardé pour le pont des apps iPhone déjà installées (il l'enveloppe) : il renvoie le lieu habituel.
function gymExIds() { return salleExIds(lieuHabituel()); }
function banned() { return new Set(Store.get("program", {}).banned || []); }
function allEx() { return Object.values(EX).concat(Object.values(customEx()).filter(x => !x.deleted)); } // exercice perso supprimé : plus proposé nulle part
// note de proximité entre deux exercices (mêmes muscles principaux, même muscle ciblé…)
function exSimilarity(a, b) {
  const A = exAny(a), B = exAny(b); let s = 0;
  A.focus.forEach(m => { if (B.focus.includes(m)) s += 4; else if (B.prim.includes(m)) s += 2; });
  A.prim.forEach(m => { if (B.prim.includes(m)) s += 2; else if (B.sec.includes(m)) s += 0.5; });
  const gA = new Set(A.prim.map(m => MUSCLES[m]?.[1])); B.prim.forEach(m => { if (gA.has(MUSCLES[m]?.[1])) s += 1; });
  if ((ALTERNATIVES[a] || []).includes(b)) s += 3;
  return s;
}
// out = true : les exercices proches qui ne sont PAS dans sa salle (fenêtre Remplacer › « Tout afficher », Vuthy 10/12)
// lieu (« Ma salle », 11/12) : faisables dans ce lieu — le lieu du jour pour la séance en cours, sinon le lieu habituel.
// Ordre : nos exercices et ceux de la personne d'abord, du plus proche au moins proche (l'ordre d'avant) ; puis le reste du catalogue,
// par paliers de proximité (comme le badge « conseillé ») et, dans un palier, les plus courants d'abord (sallePref).
// Jamais un exercice d'un autre genre : pas de cardio ni d'étirement pour remplacer de la musculation (salleGenre).
// vars = true (fenêtre Remplacer seulement) : aussi les variantes pas encore prises de nos exercices qui ont leur fiche au catalogue
// (« Développé couché (haltères) », « Squat (Smith machine) »…) — le même mouvement avec un autre matériel est souvent le meilleur
// remplaçant ; prise, elle est créée (realExId). Les simples réglages (« Pieds serrés », « Assis »…) restent dans la fiche, sous « Variantes ».
function replacementsFor(exId, exclude = [], out = false, lieu, vars = false) {
  const C = salleCtx(lieu || lieuHabituel()), ban = banned(), ex = new Set([exId, ...exclude]), genre = salleGenre(exAny(exId)), cu = customEx();
  const noms = new Set(), pool = vars ? allEx().concat(Object.values(varStubs()).filter(v => v.fiche && !cu[v.id] && !noms.has(v.name) && noms.add(v.name))) : allEx();
  const c = pool.filter(x => !ex.has(x.id) && !ban.has(x.id) && salleGenre(x) === genre && exFaisable(x.id, null, C) !== out).map(x => ({ id: x.id, s: exSimilarity(exId, x.id), p: sallePref(x) })).filter(x => x.s >= 1);
  const top = c.reduce((m, x) => (x.p ? Math.max(m, x.s) : m), 0), tier = x => (x.s >= top * 0.75 ? 0 : x.s >= top * 0.5 ? 1 : 2);
  return c.sort((p, q) => (p.p ? 1 : 0) - (q.p ? 1 : 0) || (p.p ? tier(p) - tier(q) || p.p - q.p : 0) || q.s - p.s).map(x => x.id);
}
// ---------- « Je ne veux pas faire cet exo » ----------
function refuseSheet(i, ctx = "live") {
  return () => {
    const cur = ctx === "live" ? liveWorkout()?.ex[i]?.id : S.gen?.days[S.genDay]?.ex[i]?.id; if (!cur) return "";
    const inW = ctx === "live" ? (liveWorkout().ex || []).map(e => e.id) : S.gen.days[S.genDay].ex.map(e => e.id);
    const alts = ctx === "live" ? refuseAlts(i) : replacementsFor(cur, inW).slice(0, 4);
    return `<div class="row between"><h2>Pas envie de « ${esc(getEx(cur).name)} » ?</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
      <p class="sm mut">Je te propose des exercices de ta salle qui travaillent les mêmes muscles :</p>
      ${alts.map((id, k) => { const x = getEx(id); return `<div class="entry" data-act="refusePick" data-v="${esc(id)}" data-i="${i}" data-ctx="${ctx}"><div style="width:84px;flex:none">${bodyThumbHTML({ prim: x.prim, sec: x.sec, focus: x.focus })}</div><div class="grow"><div class="b">${esc(x.name)}${k === 0 ? ` <span class="pill">conseillé</span>` : ""}</div><div class="xs mut">${x.focus.map(m => MUSCLES[m][0]).join(", ")}</div></div><div class="mut">›</div></div>`; }).join("") || `<p class="sm">Aucun équivalent trouvé dans ta salle.</p>`}
      <label class="row" style="gap:10px;margin-top:12px"><input type="checkbox" id="banForever" style="width:22px;height:22px"> <span class="sm">Ne plus jamais me proposer cet exercice</span></label>
      ${ctx === "live" ? `<button class="sec small" style="margin-top:8px" data-act="refuseDrop" data-i="${i}">Juste le retirer de la séance</button>` : ""}`;
  };
}
// remplaçant pris depuis « Pas envie » : même règle que les variantes (Vuthy, 29/11) — sans série il prend la place ;
// avec des séries, elles restent sur l'ancien exercice (terminé) et le remplaçant s'ajoute juste dessous
function refuseAlts(i) { const w = liveWorkout(), cur = w?.ex[i]?.id; return cur ? replacementsFor(cur, w.ex.map(e => e.id), false, lieuDuJour()).slice(0, 4) : []; }
// poids de départ du remplaçant (même mouvement, autre matériel ; conseil.js) : { start } à poser sur sa ligne, ou {}
// poids de départ « environ » d'une ligne de la séance (noté par « Prendre », ou variante jamais faite du programme ; conseil.js, lineStart)
const lineStartOf = e => { const g = typeof lineStart === "function" ? lineStart(e) : e && e.start; return g > 0 ? g : null; };
const liveStartOf = (e, id) => { const g = typeof liveStart === "function" ? liveStart(e, id) : null; return g > 0 ? { start: g } : {}; };
function takeAlt(i, id, ban) {
  const w = liveWorkout(); if (!w || !w.ex[i]) return null; const old = w.ex[i].id; if (id === old) return { id, added: false };
  const added = (w.ex[i].sets || []).length > 0, st = liveStartOf(w.ex[i], id);
  updW(o => { const from = o.ex[i].from || old, ss = o.ex[i].ss; if (added) { o.ex[i].done = true; o.ex[i].swapped = true; delete o.ex[i].ss; o.ex.splice(i + 1, 0, Object.assign({ id, sets: [], from: old }, ss ? { ss } : {}, st)); } else o.ex[i] = Object.assign({ id, sets: [], from }, ss ? { ss } : {}, st); }); // « from » : question de fin ; ss : le superset suit
  if (ban) banEx(old); livePlacesChanged(); return { id, added };
}
// « Juste le retirer de la séance » : sans série il quitte la séance ; avec des séries il passe terminé (rien n'est effacé)
function dropEx(i, ban) {
  const w = liveWorkout(); if (!w || !w.ex[i]) return null; const old = w.ex[i].id, kept = (w.ex[i].sets || []).length > 0;
  updW(o => { if (kept) { o.ex[i].done = true; o.ex[i].dropped = true; } else o.ex.splice(i, 1); }); if (ban) banEx(old); livePlacesChanged(); return { kept }; // dropped : retiré pour la question de fin
}
// les places des exercices ont changé (déplacé, retiré, ajouté au milieu, variante…) : ce qui est rangé par place est remis à zéro —
// kg / reps tapés (S.draft) et la correction d'une série ouverte (S.editSet), sinon « Enregistrer » écrirait sur un autre exercice
function livePlacesChanged() { if (typeof S !== "undefined") { S.draft = {}; S.editSet = null; } }
// « Modifier la séance » (livraison 4, règles : seanceedit.js) : nouvel ordre complet (permutation exacte des places, sinon refusé)
function setLiveOrder(order) {
  const w = liveWorkout(), n = w ? w.ex.length : -1;
  if (!w || !Array.isArray(order) || order.length !== n || new Set(order).size !== n || order.some(i => !Number.isInteger(i) || i < 0 || i >= n)) return false;
  updW(o => { o.ex = order.map(i => o.ex[i]); }); livePlacesChanged(); return true;
}
// « − » confirmé : avec des séries l'exercice est caché (séries enregistrées à « Terminer »), sans série il quitte la séance ;
// jamais un exercice terminé ; son chrono s'arrête sans rien noter
function removeExLive(i) {
  const w = liveWorkout(), e = w?.ex[i]; if (!e || e.hidden) return null; const r = removeInfo(e); if (!r.can) return null;
  if (typeof S !== "undefined" && S.chrono && chronoIdx(w) === i) { S.chrono = null; clearInterval(window._chr); }
  updW(o => { if (r.kind === "hide") o.ex[i].hidden = true; else o.ex.splice(i, 1); }); livePlacesChanged();
  return { kind: r.kind };
}
// question de fin de séance (livraison 5, option B, règle : seanceend.js) : ce qui a changé par rapport au modèle de la séance,
// avec les lignes de la fenêtre ; null s'il n'y a pas de séance, pas de modèle (Séance libre…) ou rien de changé
function liveChanges() {
  const w = liveWorkout(); if (!w || w.name === "Séance libre") return null; const P = program()[w.name]; if (!P || !Array.isArray(P.ex)) return null;
  const ex = (w.ex || []).filter(e => !customEx()[e.id]?.deleted); // exercice perso supprimé : ses séries restent, mais il ne revient pas au programme
  const tpl = w.subs ? P.ex.map(id => w.subs[id] || id) : P.ex; // « Ne plus me le proposer » pendant la séance (conseil.js, hideLive)
  const r = sessionChanges(tpl, ex, liveSetsPlan(w, P)); return r ? Object.assign(r, { tpl, lines: changeLines(r.changes, id => getEx(id).name) }) : null;
}
// séries écrites dans le programme (sans nombre écrit : la séance suit déjà la dernière fois, rien à garder) ; semaine de décharge : pas de comparaison
function liveSetsPlan(w, P) {
  if (typeof sxPlanOf !== "function" || (typeof isDeload === "function" && isDeload())) return null;
  const plan = {}, miss = {}, drop = {}; P.ex.forEach(id => { const q = (w.subs && w.subs[id]) || id, n = P.plan && P.plan[id] ? P.plan[id].filter(z => z.t !== "w").length : +(P.sets || {})[id] || 0; if (n) plan[q] = n; if (n && P.plan && P.plan[id]) drop[q] = P.plan[id].filter(z => z.t === "d").length; });
  sxUnchecked(w.ex, sxPlanOf(w)).forEach(x => { miss[x.id] = (miss[x.id] || 0) + x.miss; });
  return { plan, miss, drop, extra: w.extra || {}, less: !!w.pendV }; // pendV : pont iPhone qui distingue « retirée exprès » et « pas faite »
}
// la liste du modèle avec ce qui est gardé (K). Un exercice écarté pendant la séance (« Ne plus me le proposer ») n'y revient jamais :
// ligne « − » décochée = son remplaçant (w.subs) reste à sa place
function keptEx(w, r, K) { const to = {}; Object.keys(w.subs || {}).forEach(id => { to[w.subs[id]] = id; }); return [...new Set(applyChanges(r.tpl, r, K).map(id => to[id] || id))]; }
// keep : true = tout garder, une liste de clés = les cases cochées (fenêtre de fin), false = juste aujourd'hui.
// Le modèle prend ce qui est gardé, puis la séance est enregistrée
// un exercice du modèle remplacé : ses séries, reps visées, repos, plan série par série et superset passent au remplaçant (bloc 2)
function tplCarry(t, from, to) { ["sets", "reps", "rest", "plan", "ss"].forEach(q => { if (t[q] && t[q][from] != null) { t[q] = Object.assign({}, t[q]); if (t[q][to] == null) t[q][to] = clone(t[q][from]); delete t[q][from]; } }); }
function finishLive(keep) {
  const w = liveWorkout(); if (!w) return false; const r = keep ? liveChanges() : null, K = keptOf(r, keep).filter(c => c.k !== "ss");
  if (K.length) { const doc = clone(Store.get("program", {})); doc.templates = doc.templates || {}; const t = Object.assign({}, program()[w.name], { ex: keptEx(w, r, K) }); K.forEach(c => { if (c.k === "swap") tplCarry(t, c.from, c.id); });
    const to = id => (K.find(c => c.k === "swap" && c.from === id) || { id }).id; if (t.plan) t.plan = clone(t.plan); K.forEach(c => { if (c.k !== "sets") return; const id = to(c.id);
      for (let k = 0; k < 30; k++) { peSetPlanLen(t, id, c.n); if (planSets(t, id) === c.n) break; } }); // plan série par série : une série par appel
    doc.templates[w.name] = t; Store.set("program", doc); }
  ACT.finishW(); return true;
}
// Profil → Séance → Exercices écartés → « Remettre » : de nouveau proposé (les programmes ne changent pas)
function unbanEx(id) { const doc = clone(Store.get("program", {})); doc.banned = (doc.banned || []).filter(x => x !== id); Store.set("program", doc); }
function banEx(id) { const doc = clone(Store.get("program", {})); doc.banned = [...new Set([...(doc.banned || []), id])]; // retire aussi des modèles
  doc.templates = doc.templates || {}; Object.entries(program()).forEach(([n, t]) => { if (t.ex.includes(id)) { const r = replacementsFor(id, t.ex)[0]; doc.templates[n] = Object.assign({}, t, { ex: t.ex.map(e => e === id ? r : e).filter(Boolean) }); } });
  Store.set("program", doc); }
// ---------- séance fantôme : comparaison série par série avec la dernière fois ----------
// type de mesure de l'exercice (livraison 3b, 30/11 ; règles et affichage : measure.js) :
// catalogue et exercice perso → leur « mt » ; nos tractions et dips → lesté ; variante : « … assisté(e)s » → assisté,
// variante machine ou poulie → poids × reps, sinon comme l'exercice d'origine ; sinon poids × reps
const EX_MT = { pull_up: "lest", dips: "lest" };
function mtOf(exId, depth) {
  const x = getEx(exId); if (x.mt) return asMt(x.mt); if (EX_MT[exId]) return EX_MT[exId];
  if (x.parent && (depth || 0) < 5) { if (/assist/i.test(x.name || "")) return "assist";
    const v = (EX_DB[x.parent]?.[2] || []).find(t => varKey(x.parent, t) === exId); if (v && v[0] !== "libre") return "wr";
    return mtOf(x.parent, (depth || 0) + 1); }
  return "wr";
}
// poids du corps pour comparer les séries lestées / assistées (dernière pesée, sinon profil, sinon 75 kg)
const bwNow = () => +latestWeight() || 75;
function ghostCmp(cur, prev, mt) { return setCmp(cur, prev, mt || "wr", bwNow()); }
function ghostBadge(c) { return c == null ? "" : c > 0 ? `<span class="gh up" title="mieux que la dernière fois">▲</span>` : c < 0 ? `<span class="gh down" title="moins bien que la dernière fois">▼</span>` : `<span class="gh eq" title="pareil">＝</span>`; }
function ghostSummary(e, last) {
  if (!last) return ""; const cur = (e.sets || []).filter(s => !s.wu), prev = (last.sets || []).filter(s => !s.wu); if (!cur.length) return "";
  const mt = mtOf(e.id), bw = bwNow(), n = Math.min(cur.length, prev.length); let up = 0, dn = 0, eq = 0; for (let j = 0; j < n; j++) { const c = ghostCmp(cur[j], prev[j], mt); c > 0 ? up++ : c < 0 ? dn++ : eq++; }
  const vC = volM(cur.slice(0, n), mt, bw), vP = volM(prev.slice(0, n), mt, bw); const dv = vP ? Math.round((vC - vP) / vP * 100) : 0;
  const verdict = up > dn ? "📈 Tu progresses" : dn > up ? "📉 Un peu en dessous" : "➡️ Stable";
  return `<div class="xs" style="margin:4px 0"><b>${verdict}</b> vs dernière fois : ${up}▲ ${eq}＝ ${dn}▼ · ${volLabel(mt)} ${dv >= 0 ? "+" : ""}${dv} %</div>`;
}
// ---------- générateur de programme ----------
// volumes hebdo par muscle : 10-12 séries (entretien/progression) et 16-20 pour les muscles prioritaires
// (relation dose-réponse : Schoenfeld et al. 2017, J Sports Sci ; Pelland et al. 2024, méta-régression).
const SPLITS = {
  2: [["Full body A", "all"], ["Full body B", "all"]],
  3: [["Push (pecs, épaules, triceps)", "push"], ["Pull (dos, biceps)", "pull"], ["Jambes", "legs"]],
  4: [["Haut A", "upper"], ["Bas A", "legs"], ["Haut B", "upper"], ["Bas B", "legs"]],
  5: [["Push", "push"], ["Pull", "pull"], ["Jambes", "legs"], ["Haut", "upper"], ["Bas", "legs"]],
  6: [["Push A", "push"], ["Pull A", "pull"], ["Jambes A", "legs"], ["Push B", "push"], ["Pull B", "pull"], ["Jambes B", "legs"]]
};
const DAY_GROUPS = {
  push: ["Pectoraux", "Épaules avant", "Épaules latérales", "Triceps"], pull: ["Dos – largeur", "Dos – épaisseur", "Épaules arrière", "Biceps", "Avant-bras", "Trapèzes"],
  legs: ["Quadriceps", "Ischios", "Fessiers", "Mollets", "Adducteurs", "Abdos", "Lombaires"],
  upper: ["Pectoraux", "Dos – largeur", "Dos – épaisseur", "Épaules latérales", "Épaules arrière", "Biceps", "Triceps"],
  all: ["Pectoraux", "Dos – largeur", "Dos – épaisseur", "Épaules latérales", "Biceps", "Triceps", "Quadriceps", "Ischios", "Fessiers", "Abdos"]
};
function genProgram(o) {
  const split = SPLITS[o.days] || SPLITS[3]; const prio = new Set(o.prio || []); const lieu = lieuHabituel(), ok = salleExIds(lieu); // faisables dans le lieu habituel (« Ma salle », 11/12)
  const cnt = {}; split.forEach(([, k]) => DAY_GROUPS[k].forEach(g => cnt[g] = (cnt[g] || 0) + 1));
  const weekly = g => prio.has(g) ? 18 : ["Avant-bras", "Trapèzes", "Lombaires", "Adducteurs", "Abdos", "Mollets"].includes(g) ? 6 : 10;
  const maxSets = Math.max(8, Math.floor((o.minutes - 8) / 3.2));
  const isCompound = x => x.prim.length + x.sec.length >= 3;
  const used = {};
  const days = split.map(([name, k], di) => {
    const groups = DAY_GROUPS[k].slice().sort((a, b) => (prio.has(b) ? 1 : 0) - (prio.has(a) ? 1 : 0));
    // séries visées pour chaque muscle ce jour-là, ramenées à ce qui tient dans la durée choisie
    // on vise le volume complet, puis on réduit tant que la séance ne tient pas dans la durée choisie
    const usedSnap = Object.assign({}, used); let ex;
    for (let f = 1; f >= 0.3; f -= 0.05) {
      Object.keys(used).forEach(k => delete used[k]); Object.assign(used, usedSnap); ex = [];
      const needs = groups.map(g => weekly(g) / cnt[g] * f);
    // séries « dures » restantes par muscle ; un exercice compte 1 série pour ses muscles principaux
    // et 0,5 pour ses muscles secondaires (comptage fractionné, Pelland 2024)
    const rem = {}; groups.forEach((g, gi) => rem[g] = needs[gi]);
    const grpOf = ms => [...new Set(ms.map(m => MUSCLES[m]?.[1]).filter(Boolean))];
    groups.forEach(g => {
      // nos exercices et ceux de la personne ; moins de 4 pour ce muscle dans le lieu : complétés par les plus courants du catalogue (salleChoix)
      const pool = salleChoix(x => grpOf(x.prim).includes(g), lieu, 4, ok)
        .sort((a, b) => ((used[a.id] || 0) - (used[b.id] || 0)) * 3 + (isCompound(b) - isCompound(a)) * 2 + ((o.keep || []).includes(b.id) - (o.keep || []).includes(a.id)));
      while (rem[g] >= 1.5 && pool.length) {
        const x = pool.shift(); if (ex.some(e => e.id === x.id)) continue;
        const sets = rem[g] >= 4.5 ? 4 : rem[g] >= 2.5 ? 3 : 2;
        ex.push({ id: x.id, sets }); used[x.id] = (used[x.id] || 0) + 1;
        grpOf(x.prim).forEach(h => { if (h in rem) rem[h] -= sets; });
        grpOf(x.sec).filter(h => !grpOf(x.prim).includes(h)).forEach(h => { if (h in rem) rem[h] -= sets * 0.5; });
      }
    });
      if (ex.reduce((t, e) => t + e.sets, 0) <= maxSets) break;
    }
    ex.sort((a, b) => isCompound(getEx(b.id)) - isCompound(getEx(a.id)));
    return { name, ex, total: ex.reduce((t, e) => t + e.sets, 0) };
  });
  return { days, opts: o };
}
function genSheet() {
  const G = S.genOpt || (S.genOpt = { days: 3, minutes: 60, prio: [], goal: "hyp" });
  const prog = S.gen;
  return `<div class="row between"><h2>Créer un programme</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    <p class="sm mut">Avec ce qui est faisable <b>${lieuNom(lieuHabituel(), 2)}</b>, sans les exercices que tu as refusés.</p>
    <h3>Séances par semaine</h3><div class="chips">${[2, 3, 4, 5, 6].map(n => `<button class="chip ${G.days === n ? "on" : ""}" data-act="genSet" data-k="days" data-v="${n}">${n}</button>`).join("")}</div>
    <h3>Durée d'une séance</h3><div class="chips">${[45, 60, 75, 90].map(n => `<button class="chip ${G.minutes === n ? "on" : ""}" data-act="genSet" data-k="minutes" data-v="${n}">${n} min</button>`).join("")}</div>
    <h3>Muscles prioritaires</h3><div class="chips">${VOLUME_GROUPS.map(g => `<button class="chip ${G.prio.includes(g) ? "on" : ""}" data-act="genPrio" data-v="${esc(g)}">${esc(g)}</button>`).join("")}</div>
    <button style="width:100%;margin-top:12px" data-act="genGo">${prog ? "Régénérer" : "Proposer un programme"}</button>
    ${prog && typeof painCardHTML === "function" ? `<div style="margin-top:12px">${painCardHTML(prog.pain)}</div>` : ""}
    ${prog ? `<div style="margin-top:12px">${prog.days.map((d, di) => `<div class="card"><div class="row between"><h3 style="margin:0">${esc(d.name)}</h3><span class="xs mut">${d.total} séries · ~${Math.round(d.total * 3.2 + 8)} min</span></div>
      ${d.ex.map((e, i) => { const x = getEx(e.id); return `<div class="entry"><div style="width:64px;flex:none">${bodyThumbHTML({ prim: x.prim, sec: x.sec, focus: x.focus })}</div><div class="grow"><div class="sm b">${esc(x.name)}</div><div class="xs mut">${e.sets} séries · ${x.prim.map(m => MUSCLES[m]?.[1]).filter((v, k, a) => a.indexOf(v) === k).join(", ")}</div></div><button class="ghost small" data-act="genRefuse" data-d="${di}" data-i="${i}" title="Je ne veux pas cet exercice">🚫</button></div>`; }).join("")}</div>`).join("")}
      <p class="xs mut">Volume = séries <b>par muscle et par semaine</b> (pas par séance) : ~10, 16-20 pour les prioritaires, 6 pour les petits muscles. Seules les séries dures comptent (0 à 3 répétitions en réserve). Un exercice compte 1 série pour ses muscles principaux et ½ pour les secondaires : un développé couché fait aussi travailler triceps et épaules avant (Schoenfeld 2017 ; Pelland 2024). Les gros exercices passent en premier.</p>
      <div class="row" style="gap:8px"><button class="grow" data-act="genSave" data-v="replace">Remplacer mon programme</button><button class="sec grow" data-act="genSave" data-v="add">Ajouter à côté</button></div></div>` : ""}`;
}
const PROG_ACT = {
  refuse: el => openSheet(refuseSheet(+el.dataset.i, "live")),
  refusePick: el => { const i = +el.dataset.i, id = el.dataset.v, ctx = el.dataset.ctx; const ban = $("#banForever")?.checked;
    if (ctx === "live") { const w = liveWorkout(), n = (w.ex[i].sets || []).length, name = getEx(w.ex[i].id).name;
      const go = () => { takeAlt(i, id, ban); closeSheet(); toast(ban ? "Remplacé, et je ne te le proposerai plus" : "Exercice remplacé"); };
      if (!n) { go(); return; }
      S.varGo = go; openSheet(() => `<h2>${n > 1 ? `Tes ${n} séries de ${esc(name)} restent notées.` : `Ta série de ${esc(name)} reste notée.`}</h2><p class="sm mut">On continue avec ${esc(getEx(id).name)} ?</p>
        <div class="row"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="varGo">Continuer</button></div>`); }
    else { const d = S.gen.days[S.genDay]; const old = d.ex[i].id; d.ex[i].id = id; if (ban) banEx(old); openSheet(genSheet); } },
  refuseDrop: el => { const r = dropEx(+el.dataset.i, !!$("#banForever")?.checked); closeSheet(); if (r?.kept) toast("Exercice terminé : tes séries restent notées"); },
  unban: el => { unbanEx(el.dataset.v); toast(`${getEx(el.dataset.v).name} : de nouveau proposé`); render(); },
  genOpen: () => { S.gen = null; openSheet(genSheet); },
  genSet: el => { S.genOpt[el.dataset.k] = +el.dataset.v; renderSheet(); },
  genPrio: el => { const g = el.dataset.v, p = S.genOpt.prio; const k = p.indexOf(g); k >= 0 ? p.splice(k, 1) : p.push(g); renderSheet(); },
  genGo: () => { S.gen = genProgram(Object.assign({ keep: Object.values(program()).flatMap(t => t.ex) }, S.genOpt)); if (typeof genPainFix === "function") genPainFix(S.gen); renderSheet(); },
  genRefuse: el => { S.genDay = +el.dataset.d; openSheet(refuseSheet(+el.dataset.i, "gen")); },
  genSave: el => { const doc = clone(Store.get("program", {})); const t = {}; S.gen.days.forEach(d => t[d.name] = { warmup: true, ex: d.ex.map(e => e.id), sets: Object.fromEntries(d.ex.map(e => [e.id, e.sets])) });
    if (el.dataset.v === "replace") { doc.templates = t; doc.only = true; } else doc.templates = Object.assign(doc.templates || {}, t);
    Store.set("program", doc); S.gen = null; closeSheet(); toast("Programme enregistré 💪"); },
  energyInfo: () => openSheet(energyExplainSheet),
};

// ===================== BASE D'EXERCICES : matériel, photos, variantes =====================
// Photos : free-exercise-db (domaine public, github.com/yuhonas/free-exercise-db), 2 images début/fin.
const FEDB = "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/";
const exImg = (p, k = 0) => p ? `${FEDB}${p}/${k}.jpg` : "";
// vignette (192 px) servie avec l'app : visible sans réseau (choix de Vuthy, 30/11 ; fichiers : mobile/assets/exthumbs, copiés au build)
const exThumb = p => p ? `exthumbs/${p}.jpg` : "";
// 🎬 : l'exercice (ou son exercice d'origine, ou son modèle « Ressemble à… ») a un vrai mouvement de mannequin
function hasAnim(exId) { const x = getEx(exId); if (EX_ANIM[exId] || (x.parent && EX_ANIM[x.parent]) || (x.like && EX_ANIM[x.like]) || (x.like && customEx()[x.like] && (r => r && EX_ANIM[r])(likeRoot(x.like, exId)))) return true;
  // variante pas encore prise (clé « v_<origine>_<nom> ») : mannequin de l'exercice d'origine
  return /^v_/.test(exId) && Object.keys(EX_DB).some(r => exId.startsWith("v_" + r + "_") && EX_ANIM[r]); }
// ---------- « Ajouter un exercice » (bloc Exercices, livraison 2, 30/11) ----------
// tout ce qu'on peut trouver : nos exercices, le catalogue, les exercices perso (sauf supprimés),
// et les variantes de nos exercices pas encore prises (clé « v_<origine>_<nom> », créées au moment de les ajouter)
// popularité, catégorie, lieux (fiches du catalogue, 09/12) et matériel précis (kettlebell, élastique d'après le nom) : filtres et onglet Populaires.
// Même règle dans le pont de l'iPhone (mobile/src/data/bridge.ts, exPick). Jamais à la place du matériel de base (eq) : à côté (eqx).
function exPickMeta(o) {
  const x = EX[o.id] || {}, f = typeof exFicheOf === "function" ? exFicheOf(o.id) : null, c = (typeof EX_CAT !== "undefined" && EX_CAT[o.id]) || null;
  const t = o.name + " " + (o.en || []).join(" ");
  o.pop = x.pop ?? f?.pop ?? null; o.popNiv = x.popNiv ?? f?.popNiv ?? null; o.rub = x.rub || f?.rub || x.cat2 || c?.[3] || null; o.lieux = x.lieux || c?.[2] || null;
  // kettlebell : rangé avec les haltères ou « autre » dans la base ; élastique : rangé dans « autre »
  o.eqx = (o.eq === "halteres" && /kettlebell/i.test(o.name)) || (o.eq === "autre" && /kettlebell/i.test(t)) ? "kettlebell"
    : o.eq === "autre" && /[ée]lastique|\bbands?\b/i.test(t) ? "elastique" : null;
  return o;
}
function exPickItems() {
  const EN = typeof EX_EN !== "undefined" ? EX_EN : {}, EQ = typeof EX_EQ !== "undefined" ? EX_EQ : {}, cust = customEx(), seen = new Set();
  const item = (x, extra) => exPickMeta(Object.assign({ id: x.id, name: x.name, en: [x.en].concat(EN[x.id] || []).filter(Boolean), syn: x.syn || [], prim: x.prim || [],
    eq: x.eq || EQ[x.id] || "autre", img: exImgOf(x.id), anim: hasAnim(x.id), kind: x.kind || "muscu", mine: !x.lib, mt: x.mt || null }, extra || {}));
  const out = [];
  Object.values(EX).forEach(x => { seen.add(x.id); out.push(item(x)); });
  // exercice perso supprimé : ni listé, ni repris plus bas comme « variante pas encore prise »
  Object.values(cust).forEach(x => { if (seen.has(x.id)) return; seen.add(x.id); if (x.deleted) return; out.push(item(x, x.parent ? { sub: "variante de " + getEx(x.parent).name } : {})); });
  Object.keys(EX_DB).forEach(root => EX_DB[root][2].forEach(v => { const key = varKey(root, v); if (v[3] || seen.has(key)) return; seen.add(key);
    out.push(exPickMeta({ id: key, name: v[1], sub: "variante de " + getEx(root).name, en: EN[key] || [], syn: [], prim: getEx(root).prim, eq: EQ[key] || "autre",
      img: v[4] || null, anim: !!EX_ANIM[root], kind: "muscu", mine: true })); }));
  return out;
}
// usage de chaque exercice (séances où il a au moins une série) : { id: { n: nombre de séances, last: date de la dernière } }
function exUseStats() {
  const st = {};
  workouts().forEach(w => { const done = new Set(); (w.ex || []).forEach(e => { if (!(e.sets || []).length || done.has(e.id)) return; done.add(e.id);
    const o = st[e.id] || (st[e.id] = { n: 0, last: 0 }); o.n++; o.last = Math.max(o.last, w.start || 0); }); });
  return st;
}
// ajoute un exercice à la fin de la séance en cours ; une variante pas encore prise est créée (une seule fois) ; → sa place, ou null
function addExToLive(id) {
  const w = liveWorkout(); if (!w || !id) return null;
  let real = id;
  if (customEx()[id]?.deleted) return null;
  if (!EX[id] && !customEx()[id]) {
    const root = /^v_/.test(id) ? Object.keys(EX_DB).find(r => id.startsWith("v_" + r + "_")) : null;
    real = root ? ensureVariant(root, id) : null; if (!real) return null;
  }
  // retiré tout à l'heure avec des séries (caché) : la même entrée revient à la fin, ses séries avec (pas de doublon)
  const h = w.ex.findIndex(e => e.id === real && e.hidden);
  if (h >= 0) { updW(o => { const [e] = o.ex.splice(h, 1); delete e.hidden; o.ex.push(e); }); livePlacesChanged(); return liveWorkout().ex.length - 1; }
  updW(o => o.ex.push({ id: real, sets: [] })); // ajouté à la fin : les valeurs déjà tapées des autres cartes (S.draft) restent
  return liveWorkout().ex.length - 1;
}
// ---------- exercice perso (bloc Exercices, livraison 3a, maquette B + C décidée avec Vuthy le 29-30/11) ----------
// { id: 'c_…', name, cat, prim, sec, focus, eq, mt, note, like?, deleted?, created } dans program.customEx (synchronisé).
// « Ressemble à » (like) : le modèle donne mannequin, muscles, variantes, repos et type de mesure. Modifier garde l'id (historique).
const EX_CAT_OF = { delt_ant: "Épaules", delt_lat: "Épaules", delt_post: "Épaules", rot_cuff: "Épaules", pec_up: "Pectoraux", pec_mid: "Pectoraux",
  biceps_long: "Biceps", biceps_short: "Biceps", brachialis: "Biceps", brachioradialis: "Biceps", forearm: "Avant-bras", triceps_long: "Triceps", triceps_latmed: "Triceps",
  lats: "Dos", teres: "Dos", traps_up: "Dos", traps_mid: "Dos", traps_low: "Dos", erectors: "Dos", abs: "Abdos", obliques: "Abdos" };
// modèle choisi → le vrai modèle : on suit « like » / « parent » (exercice perso, variante prise ou pas encore prise),
// sans jamais boucler ni revenir à l'exercice lui-même ; → id d'un de nos exercices / du catalogue, ou d'un perso sans modèle, ou null
function likeRoot(start, selfId) {
  const all = customEx(), seen = new Set(); let cur = start;
  while (cur) { if (cur === selfId || seen.has(cur)) return null; seen.add(cur);
    if (EX[cur]) return cur;
    const c = all[cur];
    if (!c) { const r = /^v_/.test(cur) && Object.keys(EX_DB).find(k => cur.startsWith("v_" + k + "_")); return r || null; } // variante pas encore prise
    if (c.parent) cur = c.parent; else if (c.like) cur = c.like; else return cur; }
  return null;
}
function saveCustomEx(d) {
  d = d || {}; const name = String(d.name || "").trim(); if (!name) return { error: "Donne un nom à l'exercice." };
  const all = customEx(), old = d.id ? all[d.id] : null; if (d.id && !old) return { error: "Exercice introuvable." };
  const like = d.like ? likeRoot(d.like, d.id) : null;
  // muscles / mesure / repos : ceux de l'exercice choisi s'il existe vraiment (perso, variante prise), sinon ceux du vrai modèle
  const src = like ? (d.like !== d.id && (EX[d.like] || all[d.like]) ? d.like : like) : null, m = src ? getEx(src) : null;
  const prim = like ? m.prim.slice() : (d.prim || []).filter(x => MUSCLES[x]);
  if (!prim.length) return { error: "Choisis un exercice proche, ou le muscle principal sur la silhouette." };
  const sec = (Array.isArray(d.sec) ? d.sec : like ? m.sec : []).filter((x, k, a) => MUSCLES[x] && !prim.includes(x) && a.indexOf(x) === k);
  const id = old ? old.id : "c_" + uid();
  const x = Object.assign({}, old || {}, { id, name, cat: EX_CAT_OF[prim[0]] || "Jambes", prim, sec, focus: like ? (m.focus && m.focus.length ? m.focus.slice() : [prim[0]]) : [prim[0]],
    eq: d.eq || (like && (m.eq || (typeof EX_EQ !== "undefined" && (EX_EQ[src] || EX_EQ[like])))) || "autre", mt: d.mt || (like && (m.mt || getEx(like).mt)) || "wr", note: String(d.note || "").trim(), created: (old && old.created) || Date.now() });
  if (like) x.like = like; else delete x.like;
  delete x.deleted;
  const doc = clone(Store.get("program", {})); doc.customEx = Object.assign({}, doc.customEx || {}, { [id]: x });
  // le repos du modèle, à la création (ou si le modèle change) ; réglable ensuite dans la fiche comme pour tout exercice
  if (like && (!old || old.like !== like)) { doc.rest = Object.assign({}, doc.rest || {}); doc.rest[id] = restDefault(src); }
  Store.set("program", doc); if (typeof S !== "undefined") S.exItems = null;
  return { id };
}
// supprimé = caché partout (recherche, ajout), mais l'historique garde son nom
function deleteCustomEx(id) { const doc = clone(Store.get("program", {})); if (!doc.customEx?.[id]) return false;
  doc.customEx[id] = Object.assign({}, doc.customEx[id], { deleted: true });
  // retiré aussi des programmes (comme promis dans la confirmation) ; les séances passées le gardent
  doc.templates = doc.templates || {}; Object.entries(program()).forEach(([n, t]) => { if ((t.ex || []).includes(id)) doc.templates[n] = Object.assign({}, t, { ex: t.ex.filter(e => e !== id) }); });
  Store.set("program", doc); if (typeof S !== "undefined") S.exItems = null; return true; }
// champs du formulaire « Modifier l'exercice »
function customExForm(id) { const x = customEx()[id]; if (!x) return null;
  return { id, name: x.name, like: x.like || null, likeName: x.like ? getEx(x.like).name : "", eq: x.eq || "autre", prim: x.prim || [], sec: x.sec || [], mt: x.mt || "wr", note: x.note || "" }; }
const EQ_LABEL = { libre: "Poids libre", machine: "Machine", poulie: "Poulie" };
// id : [matériel, photo, variantes [matériel, nom, ce que ça change (par rapport à l'exercice), exercice de l'app, photo]]
const EX_DB = {
  lat_raise_cable: ["poulie", "Cable_Seated_Lateral_Raise", [
    ["poulie", "Câble derrière le dos", "Encore plus de tension en bas", "", ""], ["poulie", "Penché vers la poulie (lean-away)", "Plus d'amplitude", "", ""],
    ["libre", "Haltères debout", "Rien en bas, tout en haut ; faisable partout", "lat_raise_db", "Side_Lateral_Raise"], ["libre", "Allongé sur le côté", "Tension en bas, comme la poulie", "", "Lying_One-Arm_Lateral_Raise"],
    ["machine", "Machine élévations latérales", "Guidé : facile d'aller à l'échec", "", ""]]],
  lat_raise_db: ["libre", "Side_Lateral_Raise", [
    ["libre", "Assis", "Supprime l'élan", "", "Seated_Side_Lateral_Raise"], ["libre", "Allongé sur le côté", "Tension en bas du mouvement", "", "Lying_One-Arm_Lateral_Raise"],
    ["poulie", "Unilatéral poulie basse", "Tension aussi en bas : souvent plus efficace", "lat_raise_cable", "Cable_Seated_Lateral_Raise"],
    ["machine", "Machine élévations latérales", "Guidé, aucun élan possible", "", ""]]],
  shoulder_press: ["machine", "Machine_Shoulder_Military_Press", [
    ["machine", "Smith assis", "Plus lourd, trajectoire fixe", "", "Smith_Machine_Overhead_Shoulder_Press"],
    ["libre", "Haltères assis", "Plus d'amplitude, chaque bras seul", "", "Dumbbell_Shoulder_Press"], ["libre", "Barre debout (militaire)", "Plus lourd, demande du gainage", "", "Barbell_Shoulder_Press"],
    ["poulie", "Poulies basses assis", "Tension constante, trajectoire libre", "", "Seated_Cable_Shoulder_Press"]]],
  face_pull: ["poulie", "Face_Pull", [
    ["poulie", "Assis au sol", "Supprime la triche avec le dos", "", ""],
    ["libre", "Oiseau haltères penché", "Sans poulie ; moins de coiffe", "", "Reverse_Flyes"],
    ["machine", "Oiseau machine", "Arrière d'épaule isolé, moins de trapèze", "rear_delt_fly", "Reverse_Machine_Flyes"]]],
  rear_delt_fly: ["machine", "Reverse_Machine_Flyes", [
    ["machine", "Unilatéral", "Plus d'amplitude", "", ""],
    ["libre", "Oiseau haltères penché", "Sans machine, plus dur à stabiliser", "", "Reverse_Flyes"],
    ["poulie", "Oiseau poulies croisées", "Tension constante", "", "Cable_Rear_Delt_Fly"], ["poulie", "Face pull", "Ajoute trapèze moyen et coiffe", "face_pull", "Face_Pull"]]],
  tri_oh_cable: ["poulie", "Cable_Rope_Overhead_Triceps_Extension", [
    ["poulie", "Unilatéral", "Plus d'amplitude", "", ""],
    ["libre", "Haltère à deux mains", "Sans poulie ; moins de tension en haut", "", "Standing_Dumbbell_Triceps_Extension"], ["libre", "Barre EZ couché (skull crusher)", "Plus lourd, chef long un peu moins étiré", "", "EZ-Bar_Skullcrusher"],
    ["machine", "Machine triceps", "Guidé, facile d'aller à l'échec", "", "Machine_Triceps_Extension"]]],
  tri_push_uni: ["poulie", "Triceps_Pushdown", [
    ["poulie", "Corde à deux mains", "Plus rapide, un peu plus lourd", "tri_push_rope", "Triceps_Pushdown_-_Rope_Attachment"], ["poulie", "Prise inversée", "Plus de chef médial", "", "Reverse_Grip_Triceps_Pushdown"],
    ["libre", "Kickback haltère", "Tension surtout en fin de mouvement", "", "Tricep_Dumbbell_Kickback"],
    ["machine", "Dips machine", "Bien plus lourd, un peu de pecs", "", "Dip_Machine"]]],
  tri_push_rope: ["poulie", "Triceps_Pushdown_-_Rope_Attachment", [
    ["poulie", "Barre en V", "Plus lourd, moins d'écartement en bas", "", "Triceps_Pushdown_-_V-Bar_Attachment"], ["poulie", "Unilatéral", "Chaque bras seul, plus d'amplitude", "tri_push_uni", "Triceps_Pushdown"],
    ["libre", "Kickback haltère", "Tension surtout en fin de mouvement", "", "Tricep_Dumbbell_Kickback"],
    ["machine", "Dips machine", "Bien plus lourd, un peu de pecs", "", "Dip_Machine"]]],
  dips: ["libre", "Dips_-_Triceps_Version", [
    ["libre", "Buste penché", "Plus de pectoraux", "", "Dips_-_Chest_Version"], ["libre", "Lestés", "Ceinture de lest pour progresser", "", ""],
    ["machine", "Dips machine", "Charge réglable, plus stable", "", "Dip_Machine"], ["machine", "Dips assistés", "Contrepoids : pour finir une série", "", ""],
    ["poulie", "Pushdown corde", "Triceps seuls, sans pecs ni épaules", "tri_push_rope", "Triceps_Pushdown_-_Rope_Attachment"]]],
  hammer_rope: ["poulie", "Cable_Hammer_Curls_-_Rope_Attachment", [
    ["libre", "Curl marteau haltères", "Peu de tension en bas", "", "Hammer_Curls"], ["libre", "Marteau croisé", "Vers l'épaule opposée : plus de brachial", "", "Cross_Body_Hammer_Curl"],
    ["libre", "Marteau incliné", "Plus d'étirement", "", "Incline_Hammer_Curls"]]],
  bayesian_curl: ["poulie", "", [
    ["poulie", "Assis sur un banc", "Supprime l'élan", "", ""], ["poulie", "Curl face à la poulie", "Bras devant : moins d'étirement, plus de contraction", "", "Standing_Biceps_Cable_Curl"],
    ["libre", "Curl incliné haltères", "Même étirement, sans poulie", "incline_db_curl", "Incline_Dumbbell_Curl"],
    ["machine", "Curl machine", "Guidé ; bras devant, moins d'étirement", "", "Machine_Bicep_Curl"]]],
  incline_db_curl: ["libre", "Incline_Dumbbell_Curl", [
    ["libre", "Prise marteau inclinée", "Plus de brachial et brachio-radial", "", "Incline_Hammer_Curls"],
    ["poulie", "Bayesian (coude derrière)", "Même étirement, tension constante", "bayesian_curl", ""],
    ["machine", "Curl machine", "Guidé ; moins d'étirement", "", "Machine_Bicep_Curl"]]],
  preacher_curl: ["libre", "Preacher_Curl", [
    ["libre", "Unilatéral haltère", "Chaque bras seul", "", "One_Arm_Dumbbell_Preacher_Curl"],
    ["machine", "Machine pupitre", "Tension plus régulière", "", "Machine_Preacher_Curls"],
    ["poulie", "Pupitre à la poulie", "Tension aussi en haut", "", "Cable_Preacher_Curl"]]],
  cable_crunch: ["poulie", "Cable_Crunch", [
    ["poulie", "Avec rotation", "Ajoute les obliques", "", "Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists"],
    ["machine", "Crunch machine", "Assis, guidé, facile à charger", "", "Ab_Crunch_Machine"],
    ["libre", "Crunch lesté au sol", "Sans matériel ; amplitude plus courte", "", "Weighted_Crunches"]]],
  incline_press_machine: ["machine", "Leverage_Incline_Chest_Press", [
    ["machine", "Smith incliné", "Barre guidée, plus lourd", "", "Smith_Machine_Incline_Bench_Press"],
    ["libre", "Haltères inclinés", "Plus d'amplitude, plus de stabilisation", "db_incline_press", "Incline_Dumbbell_Press"], ["libre", "Barre inclinée", "Plus lourd, amplitude limitée", "", "Barbell_Incline_Bench_Press_-_Medium_Grip"],
    ["poulie", "Développé incliné poulie", "Tension constante", "", "Incline_Cable_Chest_Press"]]],
  bench_press: ["libre", "Barbell_Bench_Press_-_Medium_Grip", [
    ["libre", "Haltères", "Plus d'amplitude, moins lourd", "", "Dumbbell_Bench_Press"], ["libre", "Prise serrée", "Plus de triceps", "", "Close-Grip_Barbell_Bench_Press"],
    ["machine", "Chest press", "Guidé : échec sans risque", "chest_press", "Leverage_Chest_Press"], ["machine", "Smith", "Barre guidée, plus stable", "", "Smith_Machine_Bench_Press"],
    ["poulie", "Développé poulie debout", "Tension constante, plus léger", "", "Standing_Cable_Chest_Press"]]],
  db_incline_press: ["libre", "Incline_Dumbbell_Press", [
    ["libre", "Prise neutre", "Plus doux pour les épaules", "", "Hammer_Grip_Incline_DB_Bench_Press"],
    ["machine", "Incliné machine", "Guidé, facile d'aller à l'échec", "incline_press_machine", "Leverage_Incline_Chest_Press"],
    ["poulie", "Développé incliné poulie", "Tension constante", "", "Incline_Cable_Chest_Press"]]],
  chest_press: ["machine", "Leverage_Chest_Press", [
    ["machine", "Unilatéral", "Un bras à la fois", "", ""],
    ["libre", "Développé couché barre", "Plus lourd, plus technique", "bench_press", "Barbell_Bench_Press_-_Medium_Grip"], ["libre", "Haltères", "Plus d'amplitude", "", "Dumbbell_Bench_Press"],
    ["poulie", "Développé poulie debout", "Tension constante", "", "Standing_Cable_Chest_Press"]]],
  pec_fly_machine: ["machine", "Butterfly", [
    ["poulie", "Poulies vis-à-vis", "Tension constante, angle réglable", "", "Cable_Crossover"], ["poulie", "Poulies basses vers le haut", "Accent haut des pecs", "", "Low_Cable_Crossover"],
    ["libre", "Écarté haltères couché", "Étirement max, rien en haut", "", "Dumbbell_Flyes"]]],
  lat_pulldown_pron: ["poulie", "Wide-Grip_Lat_Pulldown", [
    ["poulie", "Prise neutre serrée", "Plus d'amplitude, bas des dorsaux", "", "V-Bar_Pulldown"], ["poulie", "Un bras", "Plus d'étirement", "", "One_Arm_Lat_Pulldown"],
    ["poulie", "Bras tendus (pull-over)", "Grand dorsal isolé, sans biceps", "", "Straight-Arm_Pulldown"],
    ["libre", "Tractions", "Poids du corps : plus dur, plus de gainage", "pull_up", "Pullups"],
    ["machine", "Tirage convergent", "Guidé, chaque bras indépendant", "", ""]]],
  pull_up: ["libre", "Pullups", [
    ["libre", "Chin-up (supination)", "Plus de biceps", "", "Chin-Up"], ["libre", "Lestées", "Pour progresser au-delà de 12 reps", "", ""],
    ["machine", "Tractions assistées", "Contrepoids : plus de reps", "", ""],
    ["poulie", "Tirage vertical", "Charge réglable, plus facile à doser", "lat_pulldown_pron", "Wide-Grip_Lat_Pulldown"]]],
  row_neutral_close: ["poulie", "Seated_Cable_Rows", [
    ["poulie", "Unilatéral", "Plus d'amplitude et de rotation", "", "Seated_One-arm_Cable_Pulley_Rows"], ["poulie", "Coudes ouverts, prise large", "Haut du dos, arrière d'épaule", "row_pron_wide", ""],
    ["libre", "Rowing haltère", "Un bras, appui sur banc", "db_row", "One-Arm_Dumbbell_Row"], ["libre", "Rowing barre penché", "Plus lourd, sollicite les lombaires", "", "Bent_Over_Barbell_Row"],
    ["machine", "Machine appui poitrine", "Aucune triche du bas du dos", "", "Lying_T-Bar_Row"]]],
  row_pron_wide: ["poulie", "", [
    ["poulie", "Prise neutre serrée", "Plus de grand dorsal", "row_neutral_close", "Seated_Cable_Rows"],
    ["libre", "Rowing barre prise large", "Plus lourd, demande du gainage", "", "Bent_Over_Barbell_Row"],
    ["machine", "T-bar avec appui", "Stable, épaisseur du dos", "", "Lying_T-Bar_Row"]]],
  db_row: ["libre", "One-Arm_Dumbbell_Row", [
    ["libre", "Allongé sur banc incliné", "Aucune triche possible", "", "Dumbbell_Incline_Row"],
    ["poulie", "Unilatéral poulie", "Tension constante", "", "Seated_One-arm_Cable_Pulley_Rows"],
    ["machine", "Machine appui poitrine", "Plus lourd, stable", "", "Lying_T-Bar_Row"]]],
  shrug: ["libre", "Dumbbell_Shrug", [
    ["libre", "Barre", "Plus lourd", "", "Barbell_Shrug"],
    ["machine", "Machine / Smith", "Stable, très lourd", "", "Leverage_Shrug"],
    ["poulie", "Poulies basses", "Tension constante", "", "Cable_Shrugs"]]],
  squat: ["libre", "Barbell_Squat", [
    ["libre", "Front squat", "Buste droit, plus de quadriceps", "", "Front_Barbell_Squat"], ["libre", "Goblet squat", "Haltère devant : technique facile", "", "Goblet_Squat"],
    ["machine", "Hack squat", "Dos calé : quadriceps, moins de lombaires", "hack_squat", "Hack_Squat"], ["machine", "Smith", "Guidé, pieds en avant possibles", "", "Smith_Machine_Squat"]]],
  leg_press: ["machine", "Leg_Press", [
    ["machine", "Pieds hauts et larges", "Plus de fessiers et d'ischios", "", ""], ["machine", "Pieds bas et serrés", "Plus de quadriceps", "", "Narrow_Stance_Leg_Press"],
    ["libre", "Squat barre", "Plus de gainage et de lombaires", "squat", "Barbell_Squat"]]],
  hack_squat: ["machine", "Hack_Squat", [
    ["machine", "Pieds serrés", "Encore plus de quadriceps", "", "Narrow_Stance_Hack_Squats"], ["machine", "Presse à cuisses", "Plus facile pour le dos", "leg_press", "Leg_Press"],
    ["libre", "Squat barre", "Plus de fessiers et de gainage", "squat", "Barbell_Squat"]]],
  leg_ext: ["machine", "Leg_Extensions", [
    ["machine", "Unilatéral", "Un côté à la fois", "", "Single-Leg_Leg_Extension"], ["machine", "Buste penché en arrière", "Étire le droit fémoral", "", ""],
    ["poulie", "Poulie basse à la cheville", "Sans machine dédiée", "", ""]]],
  bulgarian: ["libre", "Split_Squat_with_Dumbbells", [
    ["libre", "Fentes", "Pied arrière au sol : plus facile", "lunges", "Dumbbell_Lunges"],
    ["machine", "Au Smith", "Plus stable, plus lourd", "", "Smith_Single-Leg_Split_Squat"]]],
  lunges: ["libre", "Dumbbell_Lunges", [
    ["libre", "Fentes arrière", "Plus doux pour les genoux", "", "Dumbbell_Rear_Lunge"], ["libre", "Fentes marchées", "Plus d'équilibre et de cardio", "", "Barbell_Walking_Lunge"],
    ["libre", "Fente bulgare", "Pied arrière surélevé : plus dur", "bulgarian", "Split_Squat_with_Dumbbells"],
    ["machine", "Fente au Smith", "Stable", "", "Smith_Single-Leg_Split_Squat"]]],
  rdl: ["libre", "Romanian_Deadlift", [
    ["libre", "Haltères", "Trajectoire plus libre", "", "Stiff-Legged_Dumbbell_Deadlift"],
    ["machine", "Smith", "Guidé", "", "Smith_Machine_Stiff-Legged_Deadlift"], ["machine", "Leg curl assis", "Ischios seuls, sans lombaires", "seated_leg_curl", "Seated_Leg_Curl"],
    ["poulie", "Pull-through", "Plus de fessiers, moins de lombaires", "", "Pull_Through"]]],
  seated_leg_curl: ["machine", "Seated_Leg_Curl", [
    ["machine", "Buste penché en avant", "Encore plus d'étirement", "", ""], ["machine", "Couché", "Moins d'étirement, un peu de mollets", "lying_leg_curl", "Lying_Leg_Curls"],
    ["libre", "Leg curl sur ballon", "Sans machine", "", "Ball_Leg_Curl"]]],
  lying_leg_curl: ["machine", "Lying_Leg_Curls", [
    ["machine", "Assis", "Plus d'étirement : plus d'hypertrophie", "seated_leg_curl", "Seated_Leg_Curl"], ["machine", "Debout unilatéral", "Un côté à la fois", "", "Standing_Leg_Curl"],
    ["libre", "Leg curl sur ballon", "Sans machine", "", "Ball_Leg_Curl"]]],
  hip_thrust: ["libre", "Barbell_Hip_Thrust", [
    ["libre", "Glute bridge au sol", "Amplitude plus courte, plus simple", "", "Barbell_Glute_Bridge"], ["libre", "Unilatéral", "Corrige les déséquilibres", "", "Single_Leg_Glute_Bridge"],
    ["machine", "Machine hip thrust", "Rapide à installer", "", ""],
    ["poulie", "Pull-through", "Fessiers en position étirée", "", "Pull_Through"]]],
  adductor_machine: ["machine", "Thigh_Adductor", [
    ["poulie", "Poulie basse à la cheville", "Un côté, plus d'amplitude", "", ""],
    ["libre", "Copenhagen plank", "Poids du corps + gainage", "", ""]]],
  abductor_machine: ["machine", "Thigh_Abductor", [
    ["machine", "Buste penché en avant", "Plus de moyen fessier", "", ""],
    ["poulie", "Poulie basse debout", "Un côté à la fois", "", ""],
    ["libre", "Élastique aux genoux", "Sans machine", "", ""]]],
  calf_standing: ["machine", "Standing_Calf_Raises", [
    ["machine", "Assis", "Genou plié : surtout soléaire", "calf_seated", "Seated_Calf_Raise"], ["machine", "Presse à cuisses", "Sans machine dédiée", "", "Calf_Press_On_The_Leg_Press_Machine"],
    ["libre", "Une jambe sur une marche", "Plus d'amplitude", "", "Standing_Dumbbell_Calf_Raise"]]],
  calf_seated: ["machine", "Seated_Calf_Raise", [
    ["machine", "Debout", "Jambe tendue : plus de gastrocnémiens", "calf_standing", "Standing_Calf_Raises"],
    ["libre", "Haltère sur le genou", "Sans machine", "", "Dumbbell_Seated_One-Leg_Calf_Raise"]]],
  back_ext: ["machine", "Hyperextensions_Back_Extensions", [
    ["machine", "Reverse hyper", "Bas du dos sans compression", "", "Reverse_Hyperextension"],
    ["libre", "Good morning", "Plus lourd, plus technique", "", "Stiff_Leg_Barbell_Good_Morning"],
    ["poulie", "Pull-through", "Plus de fessiers", "", "Pull_Through"]]]
};

// ---------- variantes en séance (décidé avec Vuthy le 28/11) ----------
// Toutes les variantes se prennent ; celles qui ne sont qu'une phrase deviennent, la 1re fois, un vrai exercice
// « v_<parent>_<slug> » (mêmes muscles et même mannequin que l'exercice d'origine) avec son propre historique.
const slugVar = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
const varRoot = id => { const x = getEx(id); return x.parent && EX_DB[x.parent] ? x.parent : x.like && EX_DB[x.like] ? x.like : id; }; // exercice perso : les variantes de son modèle
const varKey = (parent, v) => v[3] || `v_${parent}_${slugVar(v[1])}`;
function exImgOf(exId) { const x = exAny(exId); return EX_DB[exId]?.[1] || x.img || null; } // variante sans photo à elle : pas celle de l'origine (autre matériel)
// [{ key, eq, name, desc, id|null, img|null, current }] : la version de départ en tête, puis les variantes de l'exercice d'origine
function exVariants(exId) {
  const root = varRoot(exId), db = EX_DB[root]; if (!db) return [];
  const rx = getEx(root);
  const out = [{ key: root, eq: db[0], name: rx.name, desc: "Version de départ", id: root, img: db[1] || null, current: root === exId }];
  db[2].forEach(v => { const key = varKey(root, v), id = v[3] || (customEx()[key] ? key : null);
    out.push({ key, eq: v[0], name: v[1], desc: v[2], id, img: v[4] || null, current: key === exId }); });
  const seen = new Set(); return out.filter(v => !seen.has(v.key) && seen.add(v.key));
}
// crée l'exercice d'une variante « sans fiche » (idempotent) ; renvoie son id
function ensureVariant(parentId, key) {
  if (EX[key] || customEx()[key]) return key;
  // la clé dit de quel exercice d'origine vient la variante (« v_<origine>_<nom> ») : on la retrouve même depuis un exercice voisin
  const roots = [varRoot(parentId), ...Object.keys(EX_DB).filter(r => key.startsWith("v_" + r + "_"))];
  let root = null, v = null; for (const r of roots) { v = (EX_DB[r]?.[2] || []).find(x => varKey(r, x) === key); if (v) { root = r; break; } }
  if (!v) return null;
  const px = getEx(root), doc = clone(Store.get("program", {})); doc.customEx = doc.customEx || {};
  doc.customEx[key] = { id: key, name: v[1], cat: px.cat, prim: px.prim.slice(), sec: px.sec.slice(), focus: px.focus.slice(), parent: root, img: v[4] || null, desc: v[2] };
  Store.set("program", doc); return key;
}
// ---------- fiche exercice › « Bien le faire » (= onglet Instructions de l'iPhone), maquette B validée par Vuthy le 09/12 ----------
// « L'essentiel d'abord, le reste replié » : aussi appelé · description · étapes · astuces ✓ · erreurs fréquentes (celles validées
// le 06/12 d'abord, sinon celles de la fiche) · « Variantes et alternatives » replié · « Pourquoi ça marche » replié.
// Sans fiche du catalogue (exercice perso…) : rien de nouveau ne s'affiche.
// exercice, ou variante pas encore créée (« v_… »), → { id, name, img, sub } ; inconnu ou supprimé → null
// variante pas encore prise vue comme un exercice (« Ma salle », 11/12), pour la proposer dans Remplacer comme les autres : muscles de son
// exercice de départ ; nom de sa fiche du catalogue (« Développé couché (haltères) »), sinon « <famille> – <variante> »
let _varStubs = null;
function varStubs() {
  if (_varStubs) return _varStubs; _varStubs = {};
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/s\b/g, "");
  Object.keys(EX_DB).forEach(r => (EX_DB[r][2] || []).forEach(v => { const k = varKey(r, v), px = EX[r]; if (v[3] || !px || EX[k]) return;
    const f = typeof exFicheOf === "function" ? exFicheOf(k) : null, fam = px.fam || px.name;
    _varStubs[k] = { id: k, name: (f && f.nom) || (norm(v[1]).includes(norm(fam)) ? v[1] : fam + " – " + v[1]), cat: px.cat, prim: px.prim, sec: px.sec, focus: px.focus, parent: r,
      img: v[4] || null, eq: (typeof EX_EQ !== "undefined" && EX_EQ[k]) || undefined, stub: true, fiche: !!(f && f.nom) }; }));
  return _varStubs;
}
// un exercice ou, à défaut, une variante pas encore prise
const exAny = id => EX[id] || customEx()[id] || varStubs()[id] || getEx(id);
function exRefOf(id) {
  if (EX[id] || customEx()[id]) { const x = getEx(id); if (x.deleted) return null;
    return { id, name: x.name, img: exImgOf(id), sub: x.parent && EX_DB[x.parent] ? "variante de " + getEx(x.parent).name : "" }; }
  if (!/^v_/.test(id)) return null;
  for (const r of Object.keys(EX_DB)) { if (!id.startsWith("v_" + r + "_")) continue;
    const v = EX_DB[r][2].find(z => varKey(r, z) === id); if (v) return { id, name: v[1], img: v[4] || null, sub: "variante de " + getEx(r).name }; }
  return null;
}
// nom court d'une variante (pastille) : la précision entre parenthèses, ou ce qui diffère du nom de la famille ; sinon le nom complet
function exShortName(fam, name) {
  const n = String(name || ""), base = String(fam || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (!base || n.toLowerCase().indexOf(base.toLowerCase()) !== 0 || !/^[\s(–-]/.test(n.slice(base.length))) return n;
  let rest = n.slice(base.length).trim().replace(/^[–-]\s*/, "");
  const par = rest.match(/^\(([^)]+)\)$/); if (par) rest = par[1];
  return rest && rest.length <= 28 ? rest.charAt(0).toUpperCase() + rest.slice(1) : n;
}
// textes de la fiche pour l'écran : null sans fiche du catalogue
function exInstrInfo(exId) {
  const f = typeof exFicheOf === "function" ? exFicheOf(exId) : null; if (!f) return null;
  const x = getEx(exId), norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const nm = norm(x.name), seen = new Set([nm]), syn = [];
  (f.syn || []).forEach(s => { const k = norm(s); if (k && !seen.has(k) && nm.indexOf(k) < 0 && syn.length < 4) { seen.add(k); syn.push(s); } });
  const fam = id => (EX[id] && EX[id].fam) || (typeof EX_CAT !== "undefined" && EX_CAT[id] && EX_CAT[id][0]) || "";
  const used = new Set([exId]), refs = ids => (ids || []).filter(id => !used.has(id) && used.add(id)).map(exRefOf).filter(Boolean);
  const vars = refs(f.vars).map(r => Object.assign(r, { short: /^v_/.test(r.id) && !EX[r.id] ? r.name : exShortName(fam(exId) || fam(r.id), r.name) }));
  // alternatives : le nom de leur fiche du catalogue (« Développé incliné (barre) »), jamais l'ancien nom de variante ni « variante de … »
  const alts = refs(f.alts).map(r => Object.assign(r, { name: (exFicheOf(r.id) || {}).nom || r.name, sub: "" }));
  return { desc: f.desc || "", tips: f.tips || [], errs: f.errs || [], syn, vars, alts };
}
// le HTML du bloc « Bien le faire » ajouté par la maquette B (i : place dans la séance en cours si la fiche y est ouverte)
function exInstrHTML(exId, i, live) {
  const fi = exInstrInfo(exId), t = typeof exTipsFor === "function" ? exTipsFor(exId, varRoot(exId)) : null;
  const errs = t && t.err.length ? t.err : fi ? fi.errs : [];
  const ul = (cls, a) => `<ul class="exli ${cls}">${a.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`;
  const take = (act, id) => live ? `<button class="sec small" data-act="${act}" data-v="${esc(id)}" data-i="${i}">Remplacer</button>` : "";
  let h = "";
  if (fi && fi.tips.length) h += `<h4 class="exh">Astuces</h4>${ul("extips", fi.tips)}`;
  if (typeof artBlockHTML === "function") h += artBlockHTML(exId, i, live); // « Articulations sollicitées » (09/12, cahier § 4.9)
  if (errs.length) h += `<h4 class="exh">Erreurs fréquentes</h4>${ul("exerrs", errs)}`;
  if (fi && (fi.vars.length || fi.alts.length)) {
    const nv = fi.vars.length, na = fi.alts.length;
    const cnt = [nv ? `${nv} variante${nv > 1 ? "s" : ""}` : "", na ? `${na} alternative${na > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
    const pill = (v, k) => `<span class="exvp${k >= 8 ? " more" : ""}"><button class="chip" data-act="ficheOpen" data-v="${esc(v.id)}">${esc(v.short)}</button>${take("takeVar", v.id)}</span>`;
    h += `<details class="exfold" data-fold="va"><summary><span><b>Variantes et alternatives</b><span class="xs mut">${cnt}</span></span></summary>
      ${nv ? `<h4 class="exh">Variantes</h4><div class="exvps">${fi.vars.map(pill).join("")}${nv > 8 ? `<button class="chip exmore" data-act="ficheMore">+ ${nv - 8}</button>` : ""}</div>` : ""}
      ${na ? `<h4 class="exh">Alternatives</h4>${fi.alts.map(a => `<div class="entry exv exalt"><button class="exaltgo" data-act="ficheOpen" data-v="${esc(a.id)}">${a.img ? `<span class="exvt"><img src="${esc(exThumb(a.img))}" loading="lazy" alt="" onerror="this.parentNode.remove()"></span>` : ""}<span class="grow"><span class="sm b">${esc(a.name)}</span>${a.sub ? `<span class="xs mut">${esc(a.sub)}</span>` : ""}</span></button>${take("ficheAlt", a.id)}</div>`).join("")}` : ""}
    </details>`;
  }
  if (t && t.why) h += `<details class="exfold" data-fold="why"><summary><span><b>Pourquoi ça marche</b></span></summary><p class="sm">${esc(t.why)}</p></details>`;
  return { aka: fi && fi.syn.length ? `<p class="xs mut exaka">Aussi appelé : ${fi.syn.map(esc).join(" · ")}</p>` : "", desc: fi && fi.desc ? `<p class="sm exdesc">${esc(fi.desc)}</p>` : "", rest: h };
}
// prendre une variante pour l'exercice n° i de la séance en cours
//  - aucune série faite : la variante remplace l'exercice
//  - séries déjà faites : elles restent sur l'ancien (terminé) ; la variante s'ajoute juste en dessous
//  - keep : le programme de cette séance change aussi (pas la séance déjà commencée)
function takeVar(i, key, keep) {
  const w = liveWorkout(); if (!w || !w.ex[i]) return null;
  const old = w.ex[i].id, id = ensureVariant(old, key); if (!id || id === old) return { id: old, added: false };
  const added = (w.ex[i].sets || []).length > 0, st = liveStartOf(w.ex[i], id);
  updW(o => { const from = o.ex[i].from || old, ss = o.ex[i].ss; if (added) { o.ex[i].done = true; o.ex[i].swapped = true; delete o.ex[i].ss; o.ex.splice(i + 1, 0, Object.assign({ id, sets: [], from: old }, ss ? { ss } : {}, st)); } else { o.ex[i] = Object.assign({ id, sets: [], from }, ss ? { ss } : {}, st); } }); // « from » : question de fin ; ss : le superset suit
  if (keep) { const P = program()[w.name]; const k = P ? P.ex.indexOf(old) : -1;
    if (k >= 0) { const doc = clone(Store.get("program", {})); doc.templates = doc.templates || {}; const ex = P.ex.slice(); ex[k] = id; const t = Object.assign({}, P, { ex }); tplCarry(t, old, id); doc.templates[w.name] = t; Store.set("program", doc); } }
  livePlacesChanged();
  return { id, added };
}

// ---------- fiche exercice : photo (ou 3D), muscles ciblés, variantes par matériel ----------
// i = position de l'exercice dans la séance en cours (actions « Utiliser », « Pas envie », etc.)
function exMuscleSheet(exId, i) {
  S.exEq = null; S.bodyAnim = true; S.exTab = "ex"; S.hc = null; // S.hc : choix de l'onglet Historique (période, mesure…), remis à zéro
  return () => {
    const x = getEx(exId), w = liveWorkout(), live = i != null && w?.ex[i]?.id === exId;
    const img = exImgOf(exId);
    const mn = m => esc(MUSCLES[m]?.[0] || m);
    const also = x.prim.filter(m => !x.focus.includes(m)).concat(x.sec);
    // ordre décidé avec Vuthy le 28/11 : mannequin qui clignote, muscles, variantes (à prendre), « Bien le faire » replié
    const vs = exVariants(exId), groups = Object.keys(EQ_LABEL).filter(k => vs.some(v => v.eq === k));
    const cur = groups.includes(S.exEq) ? S.exEq : groups.includes(vs.find(v => v.current)?.eq) ? vs.find(v => v.current).eq : groups[0];
    const row = v => `<div class="entry exv">${v.img ? `<div class="exvt"><img src="${esc(exImg(v.img))}" loading="lazy" alt="" onerror="this.parentNode.remove()"></div>` : ""}
      <div class="grow"><div class="sm b">${esc(v.name)}</div><div class="xs mut">${esc(v.desc)}</div></div>${v.current ? `<span class="xs mut">Actuelle</span>` : live ? `<button class="sec small" data-act="takeVar" data-v="${esc(v.key)}" data-i="${i}">Prendre</button>` : ""}</div>`;
    const cues = EX_CUES[exId] || EX_CUES[x.parent] || x.cues || [], roles = x.prim.concat(x.sec).filter((m, k, a) => a.indexOf(m) === k && MUSCLE_INFO[m]);
    const [lo, hi] = repRange(exId);
    // 2 onglets en haut (option B, décidé avec Vuthy le 29/11) : « Exercice » (l'existant) / « Historique » (record, courbe, toutes les séances)
    const tb = S.exTab === "hist" ? "hist" : "ex", ins = exInstrHTML(exId, i, live);
    return `<div class="row between"><h2 style="margin:0">${esc(x.name)}</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>${ins.aka}
      <div class="segtabs" role="tablist">${[["ex", "Exercice"], ["hist", "Historique"]].map(([k, l]) => `<button role="tab" aria-selected="${k === tb}" class="${k === tb ? "on" : ""}" data-act="exTab" data-v="${k}">${l}</button>`).join("")}</div>
      <div class="extp ${tb === "hist" ? "on" : ""}" data-p="hist">${exHistHTML(exId, w ? w._id : null)}</div>
      <div class="extp ${tb === "ex" ? "on" : ""}" data-p="ex">
      ${live ? exSugHTML(w, i) : ""}
      ${body3DHolderHTML("min(46vh, 420px)", !animFor(exId).still)}
      <div class="exmus"><span class="xs mut">Ciblé</span>${x.focus.map(m => `<span class="mtag p">${mn(m)}</span>`).join("")}${also.length ? `<br><span class="xs mut">Aussi</span>${also.map(m => `<span class="mtag">${mn(m)}</span>`).join("")}` : ""}</div>
      ${groups.length ? `<h3>Variantes</h3><div class="chips">${groups.map(k => `<button class="chip ${k === cur ? "on" : ""}" data-act="exEq" data-v="${k}">${EQ_LABEL[k]}</button>`).join("")}</div>
        ${groups.map(k => `<div class="exvar ${k === cur ? "on" : ""}" data-eq="${k}">${vs.filter(v => v.eq === k).map(row).join("")}</div>`).join("")}
        ${live ? `<p class="xs mut" style="margin:8px 0 0">À la fin de la séance, on te demandera si tu la gardes pour les prochaines fois.</p>` : ""}` : ""}
      <details class="exhow"><summary>Bien le faire</summary>
        ${img ? `<div class="phpair"><figure><img src="${exImg(img, 0)}" alt="" loading="lazy" onerror="this.parentNode.remove()"><figcaption>Début</figcaption></figure><figure><img src="${exImg(img, 1)}" alt="" loading="lazy" onerror="this.parentNode.remove()"><figcaption>Fin</figcaption></figure></div>` : ""}
        ${/^c_/.test(exId) && customEx()[exId] ? (setTimeout(() => typeof exMediaFill === "function" && exMediaFill(), 0), `<div class="exmine" data-exmedia="${esc(exId)}"></div>`) : ""}
        ${ins.desc}${cues.length ? `<ol class="sm">${cues.map(c => `<li>${esc(c)}</li>`).join("")}</ol>` : ""}${x.note ? `<div class="reco sm">${esc(x.note)}</div>` : ""}
        ${roles.map(m => `<p class="xs" style="margin:4px 0"><b>${mn(m)}</b> — ${esc(MUSCLE_INFO[m])}</p>`).join("")}${ins.rest}${img ? `<p class="xs mut">Photos : free-exercise-db (domaine public).</p>` : ""}</details>
      ${live ? `<div class="exacts"><label class="xs mut">Note (revient à la prochaine séance)<input data-act="exNote" data-i="${i}" maxlength="80" placeholder="ex. siège cran 4, prise neutre" value="${esc(w.ex[i].note || lastNote(exId, w._id))}"></label></div>` : ""}
      <div class="exacts"><label class="xs mut">Repos après chaque série <select data-act="restBase" data-v="${esc(exId)}">${Array.from({ length: 19 }, (_, k) => 30 + k * 15).map(v => `<option value="${v}" ${v === restDefault(exId) ? "selected" : ""}>${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}</option>`).join("")}</select></label>
        ${["time", "dist"].includes(mtOf(exId)) ? "" : `<label class="xs mut">Reps visées <select data-act="range" data-v="${esc(exId)}">${(REP_RANGES.some(([a, b]) => a === lo && b === hi) ? REP_RANGES : REP_RANGES.concat([[lo, hi]])).map(([a, b]) => `<option value="${a}-${b}" ${a === lo && b === hi ? "selected" : ""}>${a}-${b}</option>`).join("")}</select></label>`}</div>
      ${/^c_/.test(exId) && customEx()[exId] && !customEx()[exId].deleted ? (S.cxDelArm === exId
        ? `<div class="exacts card" style="padding:10px 12px"><div class="b sm">Supprimer « ${esc(x.name)} » ?</div><p class="xs mut" style="margin:4px 0 8px">Il disparaît de la recherche et des programmes. Tes séances passées le gardent.</p>
            <div class="row" style="gap:6px"><button class="sec small grow" data-act="cxDelNo">Annuler</button><button class="small grow" style="background:var(--red)" data-act="cxDelOk" data-v="${esc(exId)}">Supprimer</button></div></div>`
        : `<div class="exacts"><div class="row" style="gap:6px"><button class="sec small grow" data-act="cxEdit" data-v="${esc(exId)}">Modifier l'exercice</button><button class="ghost small" style="color:var(--red)" data-act="cxDel" data-v="${esc(exId)}">Supprimer</button></div></div>`) : ""}
      ${live ? `<div class="exacts"><div class="row" style="gap:6px"><button class="ghost small" data-act="rpOpen" data-i="${i}">⇄ Remplacer…</button>${typeof ssBtnHTML === "function" ? ssBtnHTML(i) : ""}${i > 0 ? `<button class="ghost small" data-act="exMove" data-i="${i}">↑ Monter</button>` : ""}</div>
        <div class="row exacts2" style="gap:6px"><button class="ghost small" data-act="hideAsk" data-i="${i}">Ne plus me le proposer</button><button class="ghost small dangertxt" data-act="exDrop" data-i="${i}">Retirer de la séance</button></div></div>` : ""}
      </div>`;
  };
}

// ---------- carte d'exercice pendant la séance : une série = 1 tap (2 si on ajuste) ----------
// Types de mesure (livraison 3b, option B choisie par Vuthy le 30/11) : les champs changent selon ce qu'on note
// (reps seules, lest +kg, aide −kg, durée avec chrono ▶, distance km + min) ; poids × reps inchangé.
function exDraft(w, e, i) {
  const [lo, hi] = repRange(e.id); const mt = mtOf(e.id); const sug = suggestion(e.id, w._id, routineOf(w)); const last = exerciseHistory(e.id, w._id, routineOf(w))[0];
  const ws = workSets(e), lastW = ws.slice(-1)[0], gs = last ? last.sets.filter(z => !z.wu)[ws.length] : null;
  const w0 = mt === "r" || mt === "time" || mt === "dist" ? 0 : mt === "wr" ? "" : 0;
  const st = mt === "wr" ? lineStartOf(e) : null; // exercice jamais fait : son poids de départ « environ », modifiable (conseil.js, liveStart, seanceStart)
  const dr = S.draft[i] || (S.draft[i] = { w: lastW?.w ?? sug.w ?? gs?.w ?? st ?? w0, r: "", rir: null, wu: false });
  if (mt === "time") { if (dr.sec === "" || dr.sec == null) dr.sec = lastW?.sec ?? sug.sec ?? gs?.sec ?? 30; return dr; }
  if (mt === "dist") { if (dr.km === "" || dr.km == null) dr.km = lastW?.km ?? gs?.km ?? 1; if (dr.min === "" || dr.min == null) dr.min = r1((lastW?.sec ?? gs?.sec ?? 600) / 60); return dr; }
  // reps toujours pré-remplies : la série précédente, sinon l'objectif du conseil (charge montée → bas de fourchette ; sinon +1 rep vs la dernière fois)
  // reps seules : la charge ne monte pas, donc au-dessus de la fourchette on continue à +1 rep (relecture du 30/11)
  if ((dr.r === "" || dr.r == null) && mt === "r") dr.r = lastW?.r ?? (gs ? Math.max(gs.r + 1, lo) : hi);
  if (dr.r === "" || dr.r == null) dr.r = lastW?.r ?? (sug.up ? lo : gs ? Math.min(Math.max(gs.r + 1, lo), hi) : hi);
  return dr;
}
// livres (Profil › Unités, relecture du 20/12) : la carte de la Salle 3D montre et prend la charge dans l'unité choisie, tout reste en kg ;
// cardKg : charge (kg) écrite ; cardIn : valeur d'une case (unité affichée) → kg. En kg, exactement comme avant.
const cardLb = () => typeof uW === "function" && uW() === "lb";
const cardKg = v => (cardLb() ? uWTxt(+v || 0) : `${v} kg`);
const cardIn = x => (cardLb() && x !== "" && x != null && !isNaN(parseFloat(x)) ? uWIn(parseFloat(x)) : x);
// texte du bouton « Valider » : « 80 kg × 8 », « 12 reps », « +10 kg × 8 », « 45 s », « 2,5 km · 12:30 »
function setLbl(dr, mt) {
  const has = v => v !== "" && v != null && !isNaN(parseFloat(v));
  if (mt === "time") return has(dr.sec) ? fmtSec(+dr.sec) : "";
  if (mt === "dist") return has(dr.km) ? fmtSet({ km: +dr.km, sec: Math.round((parseFloat(dr.min) || 0) * 60) }, "dist") : "";
  if (mt === "r" || mt === "lest" || mt === "assist") return has(dr.r) ? fmtSet({ w: parseFloat(dr.w) || 0, r: +dr.r }, mt) : "";
  return dr.w !== "" && dr.r !== "" ? `${cardKg(dr.w)} × ${dr.r}` : "";
}
// champ avec − / + (k = clé du brouillon, pas = valeur d'un tap)
const stepHTML = (i, k, label, val, step, mode) => `<div class="grow"><div class="xs mut">${label}</div><div class="stepper"><button data-act="dStep" data-i="${i}" data-k="${k}" data-v="-${step}" aria-label="Moins, ${label}">−</button><input type="number" inputmode="${mode || "decimal"}" value="${esc(val)}" data-input="draft" data-i="${i}" data-k="${k}" aria-label="${label}"><button data-act="dStep" data-i="${i}" data-k="${k}" data-v="${step}" aria-label="Plus, ${label}">+</button></div></div>`;
function exFieldsHTML(i, mt, dr) {
  const inc = +profile().increment || 2.5;
  if (mt === "time") return stepHTML(i, "sec", "Durée (s)", dr.sec, 5, "numeric");
  if (mt === "dist") return stepHTML(i, "km", "km", dr.km, 0.5) + stepHTML(i, "min", "min", dr.min, 1);
  const reps = stepHTML(i, "r", "Reps", dr.r, 1, "numeric");
  if (mt === "r") return reps;
  const lb = cardLb(), u = lb ? "lb" : "kg"; // livres : case et pas de 5 lb (unites.js)
  return stepHTML(i, "w", mt === "lest" ? `Lest +${u}` : mt === "assist" ? `Aide −${u}` : u, lb ? uWVal(dr.w) : dr.w, lb ? UNI.STEP : inc) + reps;
}
// chrono de la carte (durée) : compteur m:ss, gardé dans S.chrono (survit aux nouveaux dessins), vibration à l'objectif.
// Il suit l'exercice (exId), pas la place de la carte : monter / retirer un exercice ne le déplace pas sur un autre.
const clockTxt = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;
function chronoIdx(w) { const c = S.chrono; if (!c || !w || c.wid !== w._id) return -1; return w.ex[c.i]?.id === c.exId && !w.ex[c.i].hidden ? c.i : w.ex.findIndex(x => x.id === c.exId && !x.hidden); } // jamais un exercice retiré (caché)
function chronoTick() {
  clearInterval(window._chr);
  window._chr = setInterval(() => { const c = S.chrono; if (!c) { clearInterval(window._chr); return; } const el = $(".chronoval"); if (!el) return;
    const s = Math.floor((Date.now() - c.t0) / 1000); el.textContent = clockTxt(s);
    if (c.goal && s >= c.goal) { el.classList.add("hit"); if (!c.buzzed) { c.buzzed = true; try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} } } }, 250);
}
// charge conseillée : pastille courte + « ? » ; la raison (une phrase) s'ouvre / se ferme d'un tap, fermée par défaut
function sugPillHTML(sug, exId) {
  const p = sugPill(sug), open = !!(S.sugWhy || {})[exId];
  return `<div class="sugp"><button class="sugpill" data-act="sugWhy" data-v="${esc(exId)}" aria-expanded="${open}" aria-label="${esc(p.goal.replace("▲", "On monte :"))}. Pourquoi ?"><span>${esc(p.goal)}</span><span class="sugq" aria-hidden="true">?</span></button></div>
    <div class="sugwhy xs" ${open ? "" : "hidden"}>${esc(p.why)}</div>`;
}
// fiche de l'exercice ouverte depuis la séance : la charge conseillée (pastille « Objectif … » + « ? ») et sa raison, comme l'iPhone (fiche › Résumé,
// SugPill) ; le bloc de l'exercice dans l'onglet Séance reste épuré (inventaire du 17/12, V169). Même conseil que la carte de la Salle 3D (exCard).
function exSugHTML(w, i) {
  const e = w && w.ex[i]; if (!e || typeof suggestion !== "function") return "";
  const sug = suggestion(e.id, w._id, routineOf(w)), nW = (e.sets || []).filter(s => !s.wu).length;
  return sugPillHTML(sug.kind === "first" && !nW && lineStartOf(e) ? Object.assign({}, sug, { start: lineStartOf(e) }) : sug, e.id);
}
function exCard(w, e, i) {
  const mt = mtOf(e.id), noRir = mt === "time" || mt === "dist" || (typeof progRirOff === "function" && progRirOff()); // RIR : réglage du programme (bloc 2)
  if (e.done) { const x0 = getEx(e.id); const ws = (e.sets || []).filter(s => !s.wu);
    return `<div class="card exdone" data-act="exReopen" data-i="${i}"><div class="row between" style="align-items:center"><div><div class="b">✅ ${esc(x0.name)}</div>
      <div class="xs mut">${ws.length} série${ws.length > 1 ? "s" : ""} · ${ws.map(s => `${esc(fmtShort(s, mt))}${s.rir != null ? ` @${esc(s.rir)}` : ""}`).join(" · ")}</div></div><button class="ghost small" data-act="exReopen" data-i="${i}">Modifier</button></div></div>`; }
  const x = getEx(e.id); const sug = suggestion(e.id, w._id, routineOf(w)); const last = exerciseHistory(e.id, w._id, routineOf(w))[0];
  const prev = e.sets || [], nW = prev.filter(s => !s.wu).length, lastSets = last ? last.sets.filter(z => !z.wu) : [];
  const ed = S.editSet && S.editSet.i === i && prev[S.editSet.j] ? S.editSet : null; // série validée en cours de correction
  const dr = ed ? ed.d : exDraft(w, e, i);
  const note = e.note || lastNote(e.id, w._id), gs = lastSets[nW];
  const ch = !ed && mt === "time" && chronoIdx(w) === i ? S.chrono : null; // chrono en marche sur cette carte
  const dl = isDeload() ? `<div class="reco xs" style="margin:6px 0">🔋 Décharge : environ <b>${typeof planSets === "function" ? prDeloadSets(planSets(program()[w.name] || {}, e.id)) : Math.max(1, Math.round((program()[w.name]?.sets?.[e.id] || 3) / 2))} série(s)</b> à la charge habituelle, 3-4 reps en réserve.</div>` : "";
  const setTxt = s => mt === "wr" ? `<span class="b">${esc(cardKg(s.w))}</span><span class="b">× ${esc(s.r)} ` : `<span class="b setm">${esc(fmtSet(s, mt))}</span><span class="b">`;
  const fini = nW ? `<button class="sec small" style="flex:none;padding:8px 12px" data-act="exDone" data-i="${i}" title="Replier l'exercice">Fini</button>` : "";
  let btns;
  if (ed) btns = `<div class="row" style="margin-top:8px;gap:8px"><button class="grow" data-act="logSet" data-i="${i}" data-mt="${mt}">✓ <span class="vl">Enregistrer ${esc(setLbl(dr, mt))}</span></button><button class="danger small" style="flex:none" data-act="delSet" data-i="${i}" data-j="${ed.j}">Supprimer</button><button class="ghost small" style="flex:none" data-act="editCancel">Annuler</button></div>`;
  else if (ch) btns = `<div class="row" style="margin-top:8px;gap:8px"><button class="grow" data-act="chronoStop">■ Arrêter et noter</button><button class="ghost small" style="flex:none" data-act="chronoCancel">Annuler</button></div>`;
  else if (mt === "time") btns = `<div class="row" style="margin-top:8px;gap:8px"><button class="grow" data-act="chronoGo" data-i="${i}">▶ Lancer le chrono</button>${fini}</div>
      <button class="ghost small chronolater" data-act="logSet" data-i="${i}" data-mt="${mt}">Noter <span class="vl">${esc(setLbl(dr, mt))}</span> sans chrono</button>`;
  else btns = `<div class="row" style="margin-top:8px;gap:8px"><button class="grow" data-act="logSet" data-i="${i}" data-mt="${mt}">✓ <span class="vl">${esc(setLbl(dr, mt)) || "Valider la série"}</span></button>${fini}</div>`;
  const fields = ch ? `<div class="chrono"><div class="chronoval ${ch.goal && Date.now() - ch.t0 >= ch.goal * 1000 ? "hit" : ""}" aria-live="off">${clockTxt(Math.floor((Date.now() - ch.t0) / 1000))}</div>${ch.goal ? `<div class="xs mut">Objectif ${fmtSec(ch.goal)}</div>` : ""}</div>`
    : `<div class="row">${exFieldsHTML(i, mt, dr)}</div>
      ${mt === "wr" && barOf(e.id) ? `<div class="platebox">${dr.w ? plateHTML(dr.w, barOf(e.id)) : ""}</div>` : ""}
      <div class="row exrir">${noRir ? "" : `<span class="xs mut">RIR</span>${[0, 1, 2, 3, 4].map(v => `<button class="chip ${dr.rir === v && !dr.wu ? "on" : ""}" data-act="dRir" data-i="${i}" data-v="${v}">${v === 4 ? "4+" : v}</button>`).join("")}`}<button class="chip ${dr.wu ? "on" : ""}" data-act="dWu" data-i="${i}">Échauff.</button></div>`;
  return `<div class="card">${dl}<div class="exhead" data-act="exInfo" data-v="${esc(e.id)}" data-i="${i}"><div class="exth">${bodyThumbHTML({ prim: x.prim, sec: x.sec, focus: x.focus })}</div>
      <div class="grow"><h3 style="margin:0">${esc(x.name)}</h3><div class="xs mut">${x.focus.map(m => MUSCLES[m][0]).join(", ")}</div>${note ? `<div class="xs mut exnote">✎ ${esc(note)}</div>` : ""}</div><span class="exmore" title="Détails, variantes, note">⋯</span></div>${typeof riskLineHTML === "function" ? riskLineHTML(e.id, i) : ""}${typeof lieuLineHTML === "function" ? lieuLineHTML(e.id, i) : ""}
    ${last ? `<div class="xs mut exlast">Dernière fois (${fmtDay(dateKey(new Date(last.date)))}) : ${lastSets.map((s, k) => `<span class="${k === nW ? "nx" : ""}">${esc(fmtShort(s, mt))}${s.rir != null ? ` @${esc(s.rir)}` : ""}</span>`).join(" · ")}</div>` : ""}
    ${sugPillHTML(sug.kind === "first" && !nW && lineStartOf(e) ? Object.assign({}, sug, { start: lineStartOf(e) }) : sug, e.id)}
    ${prev.map((s, j) => { const rest = j > 0 ? s.t - prev[j - 1].t : null; const n = prev.slice(0, j + 1).filter(z => !z.wu).length; const ghostSet = !s.wu ? lastSets[n - 1] : null;
      return `<div class="set ${s.wu ? "wu" : ""} ${ed && ed.j === j ? "editing" : ""}" data-act="editSet" data-i="${i}" data-j="${j}" title="Corriger cette série"><span class="mut">${s.wu ? "É" : n}</span>${setTxt(s)}${s.wu ? "" : ghostBadge(ghostCmp(s, ghostSet, mt))}</span><span class="xs">${s.rir != null && !s.wu ? "RIR " + esc(s.rir) : ""}${rest ? ` · ${fmtDur(rest)}` : ""}</span><span class="xs mut">›</span></div>`; }).join("")}
    ${ghostSummary(e, last)}
    <div class="exin">${fields}
      ${ed ? `<div class="xs mut exnext">Correction de la série ${prev[ed.j].wu ? "d'échauffement" : prev.slice(0, ed.j + 1).filter(z => !z.wu).length}</div>`
        : ch ? "" : `<div class="xs mut exnext">Série ${nW + 1}${typeof progSetHint === "function" ? esc(progSetHint(w, e.id, nW)) : ""}${gs ? ` · la dernière fois ${mt === "wr" ? `${cardLb() ? uWNum(gs.w) : esc(gs.w)} × ${esc(gs.r)}` : esc(fmtSet(gs, mt))}` : ""}</div>`}
      ${btns}</div></div>`;
}
// le bouton Valider suit ce qu'on tape au clavier
document.addEventListener("input", ev => { const el = ev.target; if (el.dataset?.input !== "draft") return; const i = el.dataset.i;
  const v = k => $(`input[data-input=draft][data-i="${i}"][data-k="${k}"]`)?.value ?? ""; const btn = $(`[data-act=logSet][data-i="${i}"]`), b = btn && btn.querySelector(".vl");
  if (!b) return; const mt = btn.dataset.mt || "wr", lbl = setLbl({ w: cardIn(v("w")), r: v("r"), sec: v("sec"), km: v("km"), min: v("min") }, mt);
  b.textContent = mt === "time" && !(S.editSet && S.editSet.i === +i) ? lbl : (S.editSet && S.editSet.i === +i ? "Enregistrer " : "") + (lbl || "Valider la série"); });
function hcSet(key, v, el) {
  if (!S.hc) return; S.hc[key] = v;
  const p = $(".sheet .extp[data-p=hist]"); if (!p) return;
  const act = el && el.dataset.act, dv = el && el.dataset.v; p.innerHTML = exHistHTML(S.hc.id, S.hc.ex);
  const f = act === "hcAll" ? p.querySelectorAll(".hcses .hrow")[2] : act && p.querySelector(`[data-act="${act}"]${dv ? `[data-v="${dv}"]` : ""}`);
  if (f) { if (act === "hcAll") f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); }
}
Object.assign(PROG_ACT, {
  exInfo: el => { S.bodyEx = el.dataset.v; openSheet(exMuscleSheet(el.dataset.v, +el.dataset.i)); },
  exMedia: el => { S.exMedia = el.dataset.v; S.bodyAnim = true; renderSheet(); },
  sugWhy: el => { const k = el.dataset.v; S.sugWhy = S.sugWhy || {}; S.sugWhy[k] = !S.sugWhy[k]; el.setAttribute("aria-expanded", S.sugWhy[k]);
    const why = el.closest(".sugp")?.nextElementSibling; if (why) why.hidden = !S.sugWhy[k]; },
  // onglets de la fiche : on montre / cache sans tout redessiner (le corps 3D reste chargé) ; « resize » recale le corps 3D
  exTab: el => { S.exTab = el.dataset.v; $$(".sheet [data-act=exTab]").forEach(b => { b.classList.toggle("on", b === el); b.setAttribute("aria-selected", b === el); });
    $$(".sheet .extp").forEach(d => d.classList.toggle("on", d.dataset.p === S.exTab)); window.dispatchEvent(new Event("resize")); },
  // onglet Historique (bloc 3, livraison C) : on ne redessine que lui (le corps 3D de l'onglet Exercice reste chargé), le focus reste sur le bouton
  hcPer: el => hcSet("per", el.dataset.v, el), hcMet: el => hcSet("met", el.dataset.v, el),
  hcInfo: el => hcSet("info", !(S.hc && S.hc.info), el), hcAll: el => hcSet("all", true, el),
  exEq: el => { S.exEq = el.dataset.v; $$(".sheet [data-act=exEq]").forEach(b => b.classList.toggle("on", b === el)); $$(".sheet .exvar").forEach(d => d.classList.toggle("on", d.dataset.eq === S.exEq)); },
  takeVar: el => { const i = +el.dataset.i, key = el.dataset.v, w = liveWorkout(); if (!w || !w.ex[i]) return;
    const n = (w.ex[i].sets || []).length, name = getEx(w.ex[i].id).name, vname = exVariants(w.ex[i].id).find(v => v.key === key)?.name || exRefOf(key)?.name || "";
    const go = () => { const r = takeVar(i, key, false); closeSheet(); if (r) toast("Variante : " + getEx(r.id).name); }; // la question de fin remplace la case « Garder » (livraison 5)
    if (!n) { go(); return; }
    S.varGo = go; openSheet(() => `<h2>${n > 1 ? `Tes ${n} séries de ${esc(name)} restent notées.` : `Ta série de ${esc(name)} reste notée.`}</h2><p class="sm mut">On continue avec ${esc(vname)} ?</p>
      <div class="row"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="varGo">Continuer</button></div>`); },
  varGo: () => { const f = S.varGo; S.varGo = null; if (f) f(); },
  // « Variantes et alternatives » (maquette B, 09/12) : un toucher ouvre la fiche (variante pas encore créée : créée comme en séance) ;
  // « Remplacer » d'une alternative = le même chemin que « Pas envie » (takeAlt) ; d'une variante = « Prendre » (takeVar)
  ficheOpen: el => { const id = EX[el.dataset.v] || customEx()[el.dataset.v] ? el.dataset.v : ensureVariant(el.dataset.v, el.dataset.v); if (!id) return;
    openSheet(exMuscleSheet(id, null)); },
  ficheMore: el => { const box = el.closest(".exvps"); if (box) box.classList.add("all"); el.remove(); },
  ficheAlt: el => { const id = EX[el.dataset.v] || customEx()[el.dataset.v] ? el.dataset.v : ensureVariant(el.dataset.v, el.dataset.v); if (!id) return;
    el.dataset.v = id; el.dataset.ctx = "live"; PROG_ACT.refusePick(el); },
  useVar: el => { const i = +el.dataset.i, id = el.dataset.v; updW(w => { const e = w.ex[i]; if (e.id !== id) { e.from = e.from || e.id; e.id = id; } }); delete S.draft[i]; closeSheet(); toast("Variante choisie : " + getEx(id).name); },
  exMove: el => { closeSheet(); ACT.exUp(el); },
  // « Retirer » de la fiche : même confirmation que « Modifier » (une série faite ne disparaît jamais)
  exDrop: el => { S.editRm = +el.dataset.i; S.editFrom = "fiche"; openSheet(editSheet); },
});
// ---------- « Modifier la séance en cours » (bloc Exercices, livraison 4, maquette B choisie par Vuthy le 29/11) ----------
// « Modifier » à côté du titre → liste compacte : ≡ glisser pour l'ordre, « − » pour retirer (toujours confirmé), « + » pour ajouter, « OK ».
// Exercices terminés : déplaçables, sans « − ». Règles : seanceedit.js ; moteur : setLiveOrder / removeExLive (plus haut).
function editSheet() {
  const w = liveWorkout(); if (!w) { S.editRm = null; return `<h2>Pas de séance en cours</h2><button style="width:100%" data-act="closeSheet">OK</button>`; }
  if (S.editRm != null) { const e = w.ex[S.editRm]; if (e && !e.hidden) return editRmHTML(e, S.editRm); S.editRm = null; }
  const rows = visibleIdx(w.ex).map((i, v) => {
    const e = w.ex[i], x = getEx(e.id), n = (e.sets || []).length, img = exImgOf(e.id);
    return `<div class="editrow${e.done ? " done" : ""}" data-v="${v}">
      ${e.done ? `<span class="editck" aria-label="Terminé">✓</span>` : `<button class="editrm" data-act="editRm" data-i="${i}" aria-label="Retirer ${esc(x.name)}">−</button>`}
      <div class="exvt">${img ? `<img src="${exThumb(img)}" alt="" onerror="this.remove()">` : ""}</div>
      <div class="grow"><div class="b sm">${esc(x.name)}</div>${n ? `<div class="xs mut">${n} série${n > 1 ? "s" : ""} notée${n > 1 ? "s" : ""}</div>` : ""}</div>
      <span class="edith" role="button" aria-label="Glisser pour changer l'ordre de ${esc(x.name)}">≡</span></div>`; }).join("");
  return `<div class="row between" style="align-items:flex-start"><div><h2 style="margin:0">${esc(w.name)}</h2><div class="xs mut">Modifier la séance</div></div><button class="small" data-act="closeSheet">OK</button></div>
    <div class="editl">${rows || `<p class="sm mut">Plus aucun exercice dans la séance.</p>`}</div>
    <button class="sec" style="width:100%" data-act="editAdd">+ Ajouter un exercice</button>
    <p class="xs mut" style="margin:8px 2px 0">Glisse ≡ pour changer l'ordre · − pour retirer (les séries déjà faites restent notées)</p>`;
}
function editRmHTML(e, i) {
  const t = removeText(getEx(e.id).name, (e.sets || []).length);
  return `<h2>${esc(t.title)}</h2>${t.msg ? `<p class="sm mut">${esc(t.msg)}</p>` : ""}
    <div class="row" style="gap:8px;margin-top:12px"><button class="sec grow" data-act="editRmNo">Annuler</button><button class="grow" style="background:var(--red)" data-act="editRmOk" data-i="${i}">Retirer</button></div>`;
}
Object.assign(PROG_ACT, {
  editW: () => { S.editRm = null; S.editFrom = "list"; openSheet(editSheet); },
  editRm: el => { S.editRm = +el.dataset.i; renderSheet(); },
  editRmNo: () => { S.editRm = null; if (S.editFrom === "fiche") closeSheet(); else renderSheet(); },
  editRmOk: el => {
    const i = +el.dataset.i, w = liveWorkout(), name = w?.ex[i] ? getEx(w.ex[i].id).name : ""; S.editRm = null;
    const r = removeExLive(i); if (S.editFrom === "fiche") closeSheet(); else renderSheet();
    toast(!r ? "Exercice terminé : il reste dans la séance" : r.kind === "hide" ? `${name} retiré · tes séries restent notées` : `${name} retiré`);
  },
  editAdd: () => { closeSheet(); ACT.addEx(); },
});
// glisser ≡ à la souris ou au doigt : la ligne suit le pointeur, les autres se décalent ; au lâcher, nouvel ordre (orderAfterMove)
document.addEventListener("pointerdown", ev => {
  const h = ev.target.closest?.(".edith"), row = h?.closest(".editrow"), list = row?.closest(".editl"); if (!list) return;
  ev.preventDefault();
  const rows = [...list.querySelectorAll(".editrow")], from = rows.indexOf(row), y0 = ev.clientY, box = rows.map(r => r.getBoundingClientRect());
  const mids = box.map(b => b.top + b.height / 2), gap = rows.length > 1 ? box[1].top - box[0].bottom : 0, hgt = box[from].height + gap;
  let k = from; S.dragging = true; row.classList.add("drag"); try { h.setPointerCapture(ev.pointerId); } catch (e) { /* pointeur déjà relâché */ }
  const move = e => {
    const dy = e.clientY - y0; row.style.transform = `translateY(${dy}px)`;
    k = rows.filter((r, j) => j !== from && mids[j] < mids[from] + dy).length; // place finale parmi les autres lignes
    rows.forEach((r, j) => { if (j === from) return; const s = from < k && j > from && j <= k ? -hgt : k < from && j >= k && j < from ? hgt : 0; r.style.transform = s ? `translateY(${s}px)` : ""; });
  };
  const up = () => {
    h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up);
    rows.forEach(r => { r.style.transform = ""; }); row.classList.remove("drag"); S.dragging = false;
    const mf = typeof mfMoveSheet === "function" && S.sheet === mfMoveSheet && !!S.mf /* séance terminée (modifseance.js) */, w = mf ? S.mf.w : liveWorkout(), order = w ? orderAfterMove(w.ex, from, k <= from ? k : k + 1) : null;
    if (order && order.some((v, j) => v !== j)) (mf ? mfOrder : setLiveOrder)(order); // enregistre et redessine
    else if (pendingRender) render(); // un rafraîchissement arrivé pendant le geste
  };
  h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
});
// ---------- « Terminer la séance ? » (bloc Exercices, livraison 5, option B choisie par Vuthy le 30/11) ----------
// Une seule fenêtre : une case par changement, toutes cochées au départ (option 2, décision de Vuthy du 06/12) : cochée = gardée pour
// les prochaines séances, décochée = juste aujourd'hui ; puis « Terminer » et « Continuer la séance ».
// Sans changement (ou Séance libre), « Terminer la séance » finit tout de suite, comme avant. Moteur : liveChanges / finishLive.
const FIN_SYM = { "+": "add", "−": "rm", "⇄": "swap", "↕": "order" };
const finOff = () => S.finOff || (S.finOff = {}); // cases décochées
const finLine = l => l.sym ? `<b class="${FIN_SYM[l.sym] || ""}">${l.sym}</b> ${esc(l.text)}` : esc(l.text).replace(/^(.*) : /, "<b>$1</b> : ");
const finKeys = () => { const r = liveChanges(); return r ? r.lines.map(l => l.key).filter(k => !finOff()[k]) : []; };
function finishSheet() {
  const w = liveWorkout(); if (!w) return `<h2>Pas de séance en cours</h2><button style="width:100%" data-act="closeSheet">OK</button>`;
  const r = liveChanges(), n = (w.ex || []).reduce((k, e) => k + workSets(e).length, 0), m = Math.max(1, Math.round(sxDurMs(w, Date.now()) / 60000)); /* sans les pauses (bloc 2) */
  const meta = `${m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`} · ${n} série${n > 1 ? "s" : ""} · ≈ ${r0(workoutKcal(w))} kcal`;
  return `<h2 style="margin:0">Terminer la séance ?</h2><div class="xs mut" style="margin-top:2px">${meta}</div>
    ${r ? `<div class="finbox"><div class="fint">À garder pour les prochaines fois ?</div><div class="xs mut" style="margin-top:2px">Décoché : juste pour aujourd'hui.</div>
        ${r.lines.map(l => { const on = !finOff()[l.key]; return `<button class="fink" role="checkbox" aria-checked="${on}" data-act="finTog" data-v="${esc(l.key)}"><span class="finck${on ? " on" : ""}" aria-hidden="true">${on ? MS_COCHE : ""}</span><span class="grow">${finLine(l)}</span></button>`; }).join("")}</div>
      <button style="width:100%;margin-top:12px" data-act="finishKeep">Terminer</button>`
    : `<p class="xs mut">Les exercices sans série ne seront pas gardés.</p><button style="width:100%" data-act="finishOnly">Terminer</button>`}
    <button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Continuer la séance</button>`;
}
Object.assign(PROG_ACT, {
  finishAsk: () => { if (liveChanges()) { S.finOff = {}; openSheet(finishSheet); } else ACT.finishW(); },
  finTog: el => { const o = finOff(), k = el.dataset.v; if (o[k]) delete o[k]; else o[k] = true; renderSheet(); },
  // un double toucher ne finit qu'une fois : au 2e, il n'y a plus de séance en cours (finishLive ne fait rien)
  finishKeep: () => { const w = liveWorkout(), K = w ? finKeys() : []; closeSheet(); if (w && finishLive(K) && K.length) toast(`Séance enregistrée 💪 · prochaines séances ${w.name} mises à jour`); },
  finishOnly: () => { closeSheet(); finishLive(false); },
});
