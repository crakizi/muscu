// ===================== « MA SALLE » : lieux, matériel coché, exercices faisables =====================
// Cahier : docs/superpowers/specs/2026-12-11-ma-salle-design.md (décisions de Vuthy des 10 et 11/12). Lot A : les données et la règle,
// aucun écran. Trois lieux fixes (en salle, à la maison, dehors), chacun avec sa liste de matériel coché. Un exercice est faisable dans
// un lieu quand tous ses besoins y sont cochés (besoins de chaque exercice : src/exbesoins.js, généré par tools/besoins.py).
// Rangé dans le document « salle », gardé hors ligne et synchronisé comme les autres réglages ; on n'y note que ce que la personne a changé :
//   { lieu: "salle" | "maison" | "dehors"   ← son lieu habituel (absent = en salle)
//     avant: <lieu>                           ← où comptent ses séances d'avant cette fonction : le premier lieu habituel qu'elle a choisi
//                                              (absent = le lieu habituel) ; changer de lieu habituel plus tard ne déplace pas son passé
//     c: { <lieu>: { <ligne>: [1 coché / 0 décoché, quand] } }
//     m: { <id>: { nom, onglet, ex: [exercices reliés], t: créé quand, img: sa photo en petit (facultative), k: 1 si c'est un objet connu } } }
//                                             ← le matériel ajouté par la personne (cahier § 18) ; sa photo n'est que dans son document
// Sans rien de noté (personne qui avait déjà l'app) : lieu habituel = en salle, tout coché sauf les 4 lignes rares.
const SALLE_LIEUX = [["salle", "En salle", "en salle"], ["maison", "À la maison", "à la maison"], ["dehors", "Dehors", "dehors"]];
const SALLE = (() => {
  const D = (typeof window !== "undefined" && window.SALLE_DATA) || { onglets: [], lignes: [], sig: [""], ex: {} };
  // « 1+8|9? » → { g: [["barre"], ["banc", "rack"]], inc: true } : il faut une ligne cochée dans chaque groupe ; inc = demande aussi
  // quelque chose qui n'est pas dans la liste (une machine pas listée, une chaise…)
  const sig = D.sig.map(s => { const inc = /\?$/.test(s), t = s.replace(/\?$/, ""); return { g: t ? t.split("+").map(g => g.split("|").map(n => D.lignes[+n].id)) : [], inc }; });
  const by = {}; D.lignes.forEach(l => { by[l.id] = l; });
  return { onglets: D.onglets, lignes: D.lignes, by, connus: D.connus || [], need: id => (Object.prototype.hasOwnProperty.call(D.ex, id) ? sig[D.ex[id]] : null) };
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
// ---------- le matériel ajouté par la personne (cahier § 18) ----------
// Une ligne comme les autres, rangée dans son document : elle a sa case dans chaque lieu (décochée tant qu'on ne l'a pas cochée : elle est
// créée cochée dans le lieu affiché seulement, choix 14) et des exercices reliés, qui suivent sa case (règle « faisable » plus bas).
const SALLE_ONGLET_OK = o => SALLE.onglets.some(x => x[0] === o);
const sallePersoLigne = (id, m) => ({ id, nom: m.nom, onglet: SALLE_ONGLET_OK(m.onglet) ? m.onglet : "materiel", cat: "Ajoutés par toi", perso: true, connu: !!m.k, ex: (m.ex || []).slice(), img: m.img || "", t: +m.t || 0, genre: m.onglet === "materiel" ? "" : "machine" });
// toutes les lignes ajoutées, la plus récente d'abord
function sallePerso() { const m = salleDoc().m || {}; return Object.keys(m).filter(id => m[id] && m[id].nom).map(id => sallePersoLigne(id, m[id])).sort((a, b) => b.t - a.t || (a.id < b.id ? -1 : 1)); }
// une ligne, de la liste ou ajoutée
function salleLigne(id) { if (SALLE.by[id]) return SALLE.by[id]; const m = (salleDoc().m || {})[id]; return m && m.nom ? sallePersoLigne(id, m) : null; }
const salleToutes = () => SALLE.lignes.concat(sallePerso());
// exercice → les lignes ajoutées auxquelles il est relié
function salleLiens() { const o = {}; sallePerso().forEach(l => l.ex.forEach(e => { (o[e] = o[e] || []).push(l.id); })); return o; }
const salleNomCle = s => String(s || "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
// « On connaît déjà » : les objets que le catalogue attend sans les avoir dans la liste, trouvés par un bout de leur nom (« mollets »)
// → { connus: [objet + n exercices], liste: [lignes déjà dans la liste ou déjà ajoutées] }
function salleChercheMateriel(q) {
  const w = salleNomCle(q).split(" ").filter(x => x.length >= 2), deja = salleDoc().m || {};
  if (!w.length) return { connus: [], liste: [] };
  const ok = txt => { const t = salleNomCle(txt).split(" "); return w.every(x => t.some(y => y.startsWith(x) || (x.length >= 4 && x.startsWith(y) && y.length >= 4))); };
  // le nom exact d'abord, puis ses ajouts, puis la liste : sans ça un ajout nommé « Banc » passait après « Banc réglable » et « Rack + banc »,
  // n'était plus montré, et « Créer « Banc » » était proposé puis refusé (relecture du 12/12, n° 5)
  const cle = salleNomCle(q), tous = sallePerso().concat(SALLE.lignes).filter(l => ok(l.nom)), exact = tous.filter(l => salleNomCle(l.nom) === cle);
  // un objet connu qui porte le nom d'une ligne déjà là (un « belt squat » créé à la main) n'est plus proposé : il serait refusé (n° 6)
  const noms = new Set(salleToutes().map(l => salleNomCle(l.nom)));
  const connus = SALLE.connus.filter(c => !deja[c.id] && !noms.has(salleNomCle(c.nom)) && ok(c.nom + " " + (c.mots || ""))).map(c => Object.assign({}, c, { n: salleExNoms(c.ex).length }));
  return { connus: connus.slice(0, 5), liste: exact.concat(tous.filter(l => !exact.includes(l))).slice(0, Math.max(2, exact.length)) };
}
// les noms des exercices reliés, sans doublon (trois variantes « Dips machine » = un seul nom à l'écran)
// Deux exercices différents qui portent le même nom (un exercice créé par la personne avec le nom d'un exercice de l'app) gardent chacun
// leur étiquette — avant, une seule s'affichait et la retirer retirait les deux (relecture du 12/12, n° 11).
function salleExCle(id) { const x = exAny(id); return x && x.parent ? "v:" + salleExNom(id) : "i:" + id; }
function salleExNoms(ids) { const cu = customEx(), vu = new Set(), noms = new Set(), out = [];
  (ids || []).forEach(id => { if (cu[id] && cu[id].deleted) return; const n = salleExNom(id), k = salleExCle(id); if (!n || n === id || vu.has(k)) return; vu.add(k);
    out.push({ id, nom: noms.has(n) && cu[id] ? n + " (créé par toi)" : n }); noms.add(n); }); return out; }
// le nom à montrer : pour une variante, celui de sa fiche (« Squat à la Smith » plutôt que « Au Smith »)
function salleExNom(id) { const x = exAny(id); if (!x) return ""; const f = x.parent && typeof exFicheOf === "function" ? exFicheOf(id) : null; return (f && f.nom) || x.name || ""; }
// créer ou modifier une ligne ajoutée. d = { id (pour modifier), nom, onglet, ex, img ("" = sans photo), k (clé d'un objet connu) } ;
// lieu = le lieu affiché : à la création, la ligne y est cochée (et nulle part ailleurs)
// auto : ajouté depuis « Nouvel exercice » — sa case est notée « posée toute seule », elle ne vaut pas réponse à la question du lieu
// (salleQuestionDue, relecture du 12/12, n° 7)
function salleMatSave(d, lieu, auto) {
  d = d || {}; const D = clone(salleDoc()) || {}; D.m = D.m || {}; const old = d.id ? D.m[d.id] : null; if (d.id && !old) return { error: "Matériel introuvable." };
  let connu = !old && d.k ? SALLE.connus.find(c => c.id === d.k) : null; if (d.k && !old && !connu) return { error: "Matériel introuvable." };
  const nom = String(d.nom || (connu ? connu.nom : "")).trim().replace(/\s+/g, " ").slice(0, 60); if (!nom) return { error: "Donne un nom à ce matériel." };
  // créé à la main avec le nom exact d'un objet que l'app connaît (« belt squat ») : c'est cet objet, ses exercices sont reliés aussi —
  // sinon il bloquait ensuite l'objet connu du même nom (relecture du 12/12, n° 6)
  const main = !old && !d.k; if (main) connu = SALLE.connus.find(c => !D.m[c.id] && salleNomCle(c.nom) === salleNomCle(nom)) || null;
  const pris = salleToutes().find(l => l.id !== d.id && salleNomCle(l.nom) === salleNomCle(nom));
  if (pris) return { error: `« ${pris.nom} » est déjà dans ta liste${pris.perso ? "" : ` (onglet ${(SALLE.onglets.find(o => o[0] === pris.onglet) || ["", ""])[1]})`}.` };
  const id = old ? d.id : connu ? connu.id : "p_" + uid(); if (!old && D.m[id]) return { error: "Ce matériel est déjà dans ta liste." };
  const ex = (Array.isArray(d.ex) ? d.ex.concat(main && connu ? connu.ex : []) : old ? old.ex || [] : connu ? connu.ex : []).filter((x, k, a) => typeof x === "string" && a.indexOf(x) === k);
  const m = Object.assign({}, old || {}, { nom, onglet: SALLE_ONGLET_OK(d.onglet) ? d.onglet : old ? old.onglet : connu ? connu.onglet : "materiel", ex, t: old ? old.t : Date.now() });
  if (connu) m.k = 1; if (d.img !== undefined) { if (d.img) m.img = d.img; else delete m.img; }
  D.m[id] = m;
  if (!old && lieuOk(lieu)) { D.c = D.c || {}; D.c[lieu] = D.c[lieu] || {}; D.c[lieu][id] = auto ? [1, Date.now(), 1] : [1, Date.now()]; }
  Store.set("salle", D); return { id };
}
// supprimer une ligne ajoutée : ses cases partent avec elle ; aucun exercice, aucune série ne change (ils reprennent leur rangement d'avant)
function salleMatDel(id) {
  const D = clone(salleDoc()); if (!D.m || !D.m[id]) return false; delete D.m[id]; if (!Object.keys(D.m).length) delete D.m;
  Object.keys(D.c || {}).forEach(l => { delete D.c[l][id]; if (!Object.keys(D.c[l]).length) delete D.c[l]; }); if (D.c && !Object.keys(D.c).length) delete D.c;
  Store.set("salle", D); return true;
}
// relier (ou délier) un exercice à des lignes ajoutées, depuis « Créer un exercice » (cahier § 18.5) : mats = les lignes voulues pour lui
function salleLier(exId, mats) {
  const D = clone(salleDoc()); if (!D.m) return false; const veut = new Set(mats || []); let ch = false;
  Object.keys(D.m).forEach(id => { const m = D.m[id], a = m.ex || [], a1 = veut.has(id) ? (a.includes(exId) ? a : a.concat([exId])) : a.filter(x => x !== exId); if (a1.length !== a.length) { m.ex = a1; ch = true; } });
  if (ch) Store.set("salle", D); return ch;
}
function salleCoche(lieu, id) { const v = ((salleDoc().c || {})[lieu] || {})[id]; return v ? !!v[0] : salleDefaut(lieu, id); }
// cocher / décocher une ligne dans UN lieu (les autres lieux ne changent pas) ; l'heure sert à la règle « déjà fait » ci-dessous
// remettre une case exactement comme elle était (« Annuler » du lot E) : avant = ce que salleBrut() avait rendu (rien = jamais touchée)
const salleBrut = (lieu, id) => ((salleDoc().c || {})[lieu] || {})[id] || null;
function salleRemet(lieu, id, avant) {
  if (!lieuOk(lieu) || !salleLigne(id)) return false;
  const d = clone(salleDoc()); d.c = d.c || {}; d.c[lieu] = d.c[lieu] || {}; if (avant) d.c[lieu][id] = avant; else delete d.c[lieu][id];
  if (!Object.keys(d.c[lieu]).length) delete d.c[lieu]; if (!Object.keys(d.c).length) delete d.c; Store.set("salle", d); return true;
}
function salleSet(lieu, id, on) {
  if (!lieuOk(lieu) || !salleLigne(id)) return false;
  const d = clone(salleDoc()); d.c = d.c || {}; d.c[lieu] = d.c[lieu] || {}; d.c[lieu][id] = [on ? 1 : 0, Date.now()]; Store.set("salle", d); return true;
}
// tout ce qu'il faut pour juger les exercices d'un lieu, lu une seule fois : cases cochées, cases décochées par la personne (et quand),
// exercices déjà faits dans ce lieu (dernière série validée). Les séances d'avant cette fonction comptent pour le lieu habituel.
function salleCtx(lieu) {
  const hab = lieuHabituel(), D = salleDoc(), av = lieuOk(D.avant) ? D.avant : hab, L = lieuOk(lieu) ? lieu : hab, c = (D.c || {})[L] || {}, coche = {}, off = {}, fait = {}, libres = {};
  // libres : les objets « On connaît déjà » dont la case n'a jamais été touchée dans ce lieu → les exercices que l'app leur a reliés toute seule
  // (décision de Vuthy du 12/12, voir exFaisable)
  salleToutes().forEach(l => { const v = c[l.id]; coche[l.id] = v ? !!v[0] : salleDefaut(L, l.id); if (v && !v[0]) off[l.id] = +v[1] || 0; if (l.connu && !v) libres[l.id] = (SALLE.connus.find(k => k.id === l.id) || { ex: [] }).ex; });
  (typeof workouts === "function" ? workouts() : []).forEach(w => { if ((lieuOk(w.lieu) ? w.lieu : av) !== L) return;
    (w.ex || []).forEach(e => { const s = e.sets || []; if (!s.length) return; const t = s.reduce((m, q) => Math.max(m, +q.t || 0), +w.start || 0); if (t > (fait[e.id] || 0)) fait[e.id] = t; }); });
  return { lieu: L, coche, off, fait, libres, liens: salleLiens() };
}
// le cardio et les sports (course dehors, natation, football…) ne sont jamais retirés à cause du lieu. Seule exception : un exercice de
// cardio sur un appareil de la liste (tapis, vélo, rameur, corde à sauter…) suit sa case, sinon la décocher ne servirait à rien.
const salleRub = x => (typeof exRubOf === "function" ? exRubOf(x) : "");
const salleLibre = x => ["cardio", "sports"].includes(salleRub(x));
// faisable dans ce lieu ? (ctx : salleCtx(lieu), à passer quand on juge beaucoup d'exercices d'un coup)
function exFaisable(id, lieu, ctx) {
  const C = ctx || salleCtx(lieu), b = SALLE.need(id), cu = customEx()[id];
  // Un objet « On connaît déjà » relie ses exercices tout seul : dans un lieu où la personne n'a jamais touché sa case, il ne compte pas —
  // ses exercices y gardent leur rangement d'avant (« Step » ajouté à la maison ne retire plus ses exercices de la salle). Dès qu'elle
  // coche ou décoche sa case dans ce lieu, la case compte. Un matériel créé à la main, et un exercice qu'elle a relié elle-même à un objet
  // connu, gardent la règle stricte : elle a choisi ces liens.
  // (relecture du 12/12, n° 2 ; décision de Vuthy : « Oui, applique »)
  let mats = ((C.liens || {})[id] || []).filter(l => !((C.libres || {})[l] || []).includes(id)); if (!mats.length) mats = null;
  if (cu && cu.deleted) return false;
  if (cu && !b && !mats) return true;                                        // créé par la personne : toujours faisable
  const x = exAny(id), libre = salleLibre(x), ici = () => exLieuxOf(x).includes(C.lieu); // exAny : aussi une variante pas encore prise
  if (!mats && salleRub(x) === "sports") return true;                         // un sport ne se fait pas « avec le matériel de la salle »
  if (!b && !mats) return libre || ici();                                    // pas dans la table : son rangement par lieu d'aujourd'hui
  // relié à un matériel ajouté (cahier § 18.4) : ce matériel devient un besoin de plus — il en faut un de coché dans ce lieu — et il
  // remplace le besoin « hors de la liste » de l'exercice (on sait maintenant quel objet il attend)
  const G = (b ? b.g : []).concat(mats ? [mats] : []);
  const manque = G.filter(g => !g.some(l => C.coche[l])), hors = !mats && b.inc && !libre && !ici();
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
  const C = salleCtx(lieu), p = ((C.liens || {})[id] || []).find(l => C.coche[l]); if (p) return salleLigne(p); // d'abord le matériel ajouté auquel il est relié
  const b = SALLE.need(id); if (!b) return null;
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
