// ===================== « MA SALLE » : lieux, matériel coché, exercices faisables =====================
// Cahier : docs/superpowers/specs/2026-12-11-ma-salle-design.md (décisions de Vuthy des 10 et 11/12). Lot A : les données et la règle,
// aucun écran. Trois lieux fixes (en salle, à la maison, dehors), chacun avec sa liste de matériel coché. Un exercice est faisable dans
// un lieu quand tous ses besoins y sont cochés (besoins de chaque exercice : src/exbesoins.js, généré par tools/besoins.py).
// Rangé dans le document « salle », gardé hors ligne et synchronisé comme les autres réglages ; on n'y note que ce que la personne a changé :
//   { lieu: "salle" | "maison" | "dehors"   ← son lieu habituel (absent = en salle)
//     avant: <lieu>                           ← où comptent ses séances d'avant cette fonction : le premier lieu habituel qu'elle a choisi
//                                              (absent = le lieu habituel) ; changer de lieu habituel plus tard ne déplace pas son passé
//     c: { <lieu>: { <ligne>: [1 coché / 0 décoché, quand] } } }
// Sans rien de noté (personne qui avait déjà l'app) : lieu habituel = en salle, tout coché sauf les 4 lignes rares.
const SALLE_LIEUX = [["salle", "En salle", "en salle"], ["maison", "À la maison", "à la maison"], ["dehors", "Dehors", "dehors"]];
const SALLE = (() => {
  const D = (typeof window !== "undefined" && window.SALLE_DATA) || { onglets: [], lignes: [], sig: [""], ex: {} };
  // « 1+8|9? » → { g: [["barre"], ["banc", "rack"]], inc: true } : il faut une ligne cochée dans chaque groupe ; inc = demande aussi
  // quelque chose qui n'est pas dans la liste (une machine pas listée, une chaise…)
  const sig = D.sig.map(s => { const inc = /\?$/.test(s), t = s.replace(/\?$/, ""); return { g: t ? t.split("+").map(g => g.split("|").map(n => D.lignes[+n].id)) : [], inc }; });
  const by = {}; D.lignes.forEach(l => { by[l.id] = l; });
  return { onglets: D.onglets, lignes: D.lignes, by, need: id => (Object.prototype.hasOwnProperty.call(D.ex, id) ? sig[D.ex[id]] : null) };
})();
const salleDoc = () => Store.get("salle", {});
const lieuOk = l => SALLE_LIEUX.some(x => x[0] === l);
const lieuNom = (l, k = 1) => (SALLE_LIEUX.find(x => x[0] === l) || SALLE_LIEUX[0])[k];
// les mots de chaque lieu (lot D) : en salle on garde « dans ta salle » ; ailleurs « faisable à la maison », « faisable dehors »
const LIEU_TXT = {
  salle: { n: n => `${n} dans ta salle`, zero: "Aucun dans ta salle", hors: "pas dans ta salle", seul: "Ta salle seulement ›", vide: "de ta salle", pas: "Pas dans ta salle", dans: "dans ta salle" },
  maison: { n: n => `${n} faisable${n > 1 ? "s" : ""} à la maison`, zero: "Aucun faisable à la maison", hors: "pas faisable à la maison", seul: "À la maison seulement ›", vide: "faisable à la maison", pas: "Pas faisable à la maison", dans: "à la maison" },
  dehors: { n: n => `${n} faisable${n > 1 ? "s" : ""} dehors`, zero: "Aucun faisable dehors", hors: "pas faisable dehors", seul: "Dehors seulement ›", vide: "faisable dehors", pas: "Pas faisable dehors", dans: "dehors" } };
const lieuTxt = l => LIEU_TXT[lieuOk(l) ? l : "salle"];
// lieu habituel : celui de la question du début (lot C) ; lieu du jour : celui de la séance en cours (il se choisit sur la séance, lot D)
function lieuHabituel() { const l = salleDoc().lieu; return lieuOk(l) ? l : "salle"; }
function lieuDuJour() { const w = typeof liveWorkout === "function" ? liveWorkout() : null; return w && lieuOk(w.lieu) ? w.lieu : lieuHabituel(); }
function setLieuHabituel(l) { if (!lieuOk(l)) return false; const d = Object.assign({}, salleDoc(), { lieu: l }); if (!lieuOk(d.avant)) d.avant = l; Store.set("salle", d); return true; }
// coché au départ : en salle, les 46 lignes (pas les 4 rares) ; à la maison, haltères, élastiques, banc ; dehors, barre de traction, barres de dips
const salleDefaut = (lieu, id) => { const l = SALLE.by[id]; return !!l && (lieu === "salle" ? !l.rare : !!l[lieu]); };
function salleCoche(lieu, id) { const v = ((salleDoc().c || {})[lieu] || {})[id]; return v ? !!v[0] : salleDefaut(lieu, id); }
// cocher / décocher une ligne dans UN lieu (les autres lieux ne changent pas) ; l'heure sert à la règle « déjà fait » ci-dessous
// remettre une case exactement comme elle était (« Annuler » du lot E) : avant = ce que salleBrut() avait rendu (rien = jamais touchée)
const salleBrut = (lieu, id) => ((salleDoc().c || {})[lieu] || {})[id] || null;
function salleRemet(lieu, id, avant) {
  if (!lieuOk(lieu) || !SALLE.by[id]) return false;
  const d = clone(salleDoc()); d.c = d.c || {}; d.c[lieu] = d.c[lieu] || {}; if (avant) d.c[lieu][id] = avant; else delete d.c[lieu][id];
  if (!Object.keys(d.c[lieu]).length) delete d.c[lieu]; if (!Object.keys(d.c).length) delete d.c; Store.set("salle", d); return true;
}
function salleSet(lieu, id, on) {
  if (!lieuOk(lieu) || !SALLE.by[id]) return false;
  const d = clone(salleDoc()); d.c = d.c || {}; d.c[lieu] = d.c[lieu] || {}; d.c[lieu][id] = [on ? 1 : 0, Date.now()]; Store.set("salle", d); return true;
}
// tout ce qu'il faut pour juger les exercices d'un lieu, lu une seule fois : cases cochées, cases décochées par la personne (et quand),
// exercices déjà faits dans ce lieu (dernière série validée). Les séances d'avant cette fonction comptent pour le lieu habituel.
function salleCtx(lieu) {
  const hab = lieuHabituel(), D = salleDoc(), av = lieuOk(D.avant) ? D.avant : hab, L = lieuOk(lieu) ? lieu : hab, c = (D.c || {})[L] || {}, coche = {}, off = {}, fait = {};
  SALLE.lignes.forEach(l => { const v = c[l.id]; coche[l.id] = v ? !!v[0] : salleDefaut(L, l.id); if (v && !v[0]) off[l.id] = +v[1] || 0; });
  (typeof workouts === "function" ? workouts() : []).forEach(w => { if ((lieuOk(w.lieu) ? w.lieu : av) !== L) return;
    (w.ex || []).forEach(e => { const s = e.sets || []; if (!s.length) return; const t = s.reduce((m, q) => Math.max(m, +q.t || 0), +w.start || 0); if (t > (fait[e.id] || 0)) fait[e.id] = t; }); });
  return { lieu: L, coche, off, fait };
}
// le cardio et les sports (course dehors, natation, football…) ne sont jamais retirés à cause du lieu. Seule exception : un exercice de
// cardio sur un appareil de la liste (tapis, vélo, rameur, corde à sauter…) suit sa case, sinon la décocher ne servirait à rien.
const salleRub = x => (typeof exRubOf === "function" ? exRubOf(x) : "");
const salleLibre = x => ["cardio", "sports"].includes(salleRub(x));
// faisable dans ce lieu ? (ctx : salleCtx(lieu), à passer quand on juge beaucoup d'exercices d'un coup)
function exFaisable(id, lieu, ctx) {
  const C = ctx || salleCtx(lieu), b = SALLE.need(id), cu = customEx()[id];
  if (cu && cu.deleted) return false;
  if (cu && !b) return true;                                                 // créé par la personne : toujours faisable
  const x = exAny(id), libre = salleLibre(x), ici = () => exLieuxOf(x).includes(C.lieu); // exAny : aussi une variante pas encore prise
  if (salleRub(x) === "sports") return true;                                  // un sport ne se fait pas « avec le matériel de la salle »
  if (!b) return libre || ici();                                             // pas dans la table : son rangement par lieu d'aujourd'hui
  const manque = b.g.filter(g => !g.some(l => C.coche[l])), hors = b.inc && !libre && !ici();
  if (!manque.length && !hors) return true;
  // déjà fait dans ce lieu : faisable quand même (la salle a une machine qui n'est pas dans la liste…), sauf si la personne a décoché
  // un de ses besoins APRÈS l'avoir fait — alors la case décochée compte, jusqu'à ce qu'elle refasse l'exercice dans ce lieu
  const t = C.fait[id] || 0; return t > 0 && manque.every(g => g.every(l => (C.off[l] || 0) < t));
}
// tous les exercices faisables dans un lieu (catalogue, exercices de départ, exercices et variantes de la personne)
function salleExIds(lieu) { const C = salleCtx(lieu), s = new Set(); allEx().forEach(x => { if (exFaisable(x.id, null, C)) s.add(x.id); }); return s; }
// la ligne à décocher quand on ne peut pas faire un exercice ici (lot E, « Pas cette machine ici ? ») : un de ses besoins cochés dans le
// lieu, le plus précis d'abord (une machine avant un matériel) ; null s'il n'a aucun besoin coché
function exLigneCochee(id, lieu) {
  const b = SALLE.need(id); if (!b) return null; const C = salleCtx(lieu);
  const ls = b.g.flatMap(g => g.filter(l => C.coche[l])); if (!ls.length) return null;
  return SALLE.by[ls.find(l => SALLE.by[l].onglet === "machines") || ls.find(l => SALLE.by[l].genre === "machine") || ls[0]];
}
// préférence entre deux exercices aussi proches : les nôtres et ceux de la personne, puis les plus courants du catalogue (fiche « essentiel »,
// « courant »), puis le reste — sans elle, le catalogue entier (1 500 exercices) noierait les exercices connus sous des variantes rares
const sallePref = x => (!x.lib ? 0 : x.popNiv === 0 ? 1 : x.popNiv === 1 ? 2 : 3);
// genre d'un exercice pour les remplacements : force (musculation, poids du corps, haltérophilie), cardio (cardio, HIIT, sports), mobilité
const salleGenre = x => { const r = typeof exRubOf === "function" ? exRubOf(x) : "muscu"; return x.kind === "etirement" || r === "mobilite" ? "mob" : ["cardio", "sports", "hiit"].includes(r) ? "cardio" : "force"; };
// exercices à proposer d'office pour un muscle (générateur de programme, fiche d'un muscle) : nos exercices de départ et ceux de la personne.
// Quand le lieu en enlève (pas de machines à la maison…) et qu'il en reste moins de `min`, on complète avec les plus courants du catalogue
// (musculation, à son niveau) — jamais au-delà de ce qu'une salle où tout est coché propose : là, le résultat est celui d'avant.
function salleChoix(test, lieu, min, ok) {
  const feas = ok || salleExIds(lieu), ban = banned(), lvl = typeof userLevel === "function" ? userLevel() : 2, cu = customEx();
  const tous = allEx().filter(x => !ban.has(x.id) && !(cu[x.id] && cu[x.id].deleted) && test(x)), all = tous.filter(x => feas.has(x.id)), base = all.filter(x => !x.lib);
  min = Math.min(min, tous.filter(x => !x.lib).length);
  if (base.length >= min) return base;
  const plus = all.filter(x => x.lib && x.popNiv != null && x.popNiv <= 1 && (x.kind || "muscu") === "muscu" && ["muscu", "calisthenie"].includes(exRubOf(x)) && (+x.niv || 1) <= Math.max(lvl, 1))
    .sort((a, b) => a.popNiv - b.popNiv || exPopOf(a) - exPopOf(b));
  return base.concat(plus.slice(0, min - base.length));
}
