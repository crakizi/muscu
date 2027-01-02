// ===================== LE MÊME EXERCICE SUR DEUX LIGNES : UN SEUL HISTORIQUE (option A, Vuthy, 01/01/2027) =====================
// Deux identifiants du catalogue pour le même exercice (EX_MEME, exnoms.js) : historique, records, courbe et charge proposée sont
// réunis À L'AFFICHAGE. Aucune séance n'est jamais modifiée : chaque série garde son identifiant d'origine.
// « Séparer » (menu ⋯) est gardé dans le programme synchronisé (program.sep : { premier identifiant du groupe: 1 }) ; « Réunir » l'enlève.
// Réunis seulement si le nom affiché ET la mesure sont les mêmes : une charge n'est jamais mélangée à une aide, à un lest ou à des reps seules,
// et un exercice renommé par la personne garde sa propre ligne.
// Le côté Amis (friends.js, friendsview.js, classement) garde son calcul d'avant : recordLog sans « ru ».
const hjGroup = id => (Object.prototype.hasOwnProperty.call(EX_JUM, id) ? EX_JUM[id] : null);
const hjSep = g => { const s = Store.get("program", {}).sep || {}; return g.some(k => s[k]); };
const hjBase = id => { const g = hjGroup(id); return g ? `${g[0]}|${mtOf(id)}|${getEx(id).name}` : id; };
const hjKey = id => { const g = hjGroup(id); return !g || hjSep(g) ? id : hjBase(id); };
// les identifiants lus ensemble avec celui-ci (lui d'abord)
const hjIds = id => { const g = hjGroup(id); if (!g || hjSep(g)) return [id]; const b = hjBase(id); return [id].concat(g.filter(k => k !== id && hjBase(k) === b)); };
const hjSame = id => { const L = hjIds(id); return L.length < 2 ? x => x === id : x => L.includes(x); };
// les passages de l'exercice dans une séance : le même identifiant d'abord (un programme peut contenir les deux lignes)
const hjIn = (w, id, same = hjSame(id)) => { const L = (w.ex || []).filter(e => same(e.id)); return L.length < 2 ? L : L.filter(e => e.id === id).concat(L.filter(e => e.id !== id)); };
// la ligne montrée pour chaque groupe : l'identifiant fait le plus récemment
function hjVus(ws) {
  const K = {}, at = {}, vu = {}, key = id => (Object.prototype.hasOwnProperty.call(K, id) ? K[id] : (K[id] = hjKey(id)));
  ws.forEach(w => (w.ex || []).forEach(e => { if (!hjGroup(e.id) || !(e.sets || []).length) return; const k = key(e.id); if (k !== e.id && !(at[k] > (w.start || 0))) { at[k] = w.start || 0; vu[k] = e.id; } }));
  return id => (hjGroup(id) && vu[key(id)]) || id;
}
// « sep » : deux lignes faites et réunies, on peut les séparer ; « join » : séparées, on peut toujours les réunir, depuis l'une ou l'autre ;
// null : rien à séparer, une seule a été faite
function hjState(id) {
  const g = hjGroup(id); if (!g) return null; const b = hjBase(id), L = g.filter(k => hjBase(k) === b); if (L.length < 2) return null; if (hjSep(g)) return "join";
  const fait = new Set(); workouts().forEach(w => (w.ex || []).forEach(e => { if (L.includes(e.id) && workSets(e).length) fait.add(e.id); }));
  return fait.size < 2 ? null : "sep";
}
function hjSet(id, sep) {
  const g = hjGroup(id); if (!g) return false; const doc = clone(Store.get("program", {})), s = Object.assign({}, doc.sep); g.forEach(k => { delete s[k]; }); if (sep) s[g[0]] = 1;
  if (Object.keys(s).length) doc.sep = s; else delete doc.sep; Store.set("program", doc); S.exItems = null; if (typeof FAT !== "undefined") FAT.cache = null; return true;
}
const HJ_TXT = { sep: ["Séparer les historiques", "Deux lignes du même exercice, montrées ensemble"], join: ["Réunir les historiques", "Deux lignes du même exercice, montrées à part"] };
const HJ_SAID = { sep: "Historiques séparés. Tes séances n'ont pas changé.", join: "Historiques réunis. Tes séances n'ont pas changé." };
// bouton du menu ⋯ (rien si l'exercice n'a qu'une ligne)
const hjInfo = id => { const k = hjState(id); return k ? { k, t: HJ_TXT[k][0], s: HJ_TXT[k][1] } : null; };
function hjSwap(id) { const k = hjState(id); if (!k) return null; hjSet(id, k === "sep"); return { k, said: HJ_SAID[k] }; }
Object.assign(ACT, {
  hjSwap: el => { const id = el.dataset.v, r = hjSwap(id); if (S.sheet) closeSheet(); if (!r) return; render(); pdToast(r.said, () => { hjSet(id, r.k === "join"); render(); }); },
  hjMenu: el => { const id = el.dataset.v, h = hjInfo(id); if (h) openSheet(svMenuSheet(getEx(id).name, [`<button data-act="hjSwap" data-v="${esc(id)}">${h.t}</button>`], h.s)); }
});
