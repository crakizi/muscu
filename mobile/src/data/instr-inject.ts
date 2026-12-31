// Fiche exercice › Instructions, maquette B validée par Vuthy le 09/12 : « Aussi appelé », variantes et alternatives (nom complet, 31/12)
// d'un exercice, d'après sa fiche du catalogue. Copie de exRefOf / exInstrInfo de dev/src/program.js, injectée par le
// pont seulement si l'app web publiée ne les a pas encore (même règle que les autres copies de bridge.ts). Testé : instr-inject.test.ts
export const INSTR_JS = String.raw`  if (typeof exInstrInfo !== 'function') {
    window.exRefOf = function(id){ if (EX[id] || customEx()[id]) { var x = getEx(id); if (x.deleted) return null;
        return { id: id, name: x.name, img: exImgOf(id) }; }
      if (!/^v_/.test(id)) return null; var ks = Object.keys(EX_DB);
      for (var k = 0; k < ks.length; k++) { var r = ks[k]; if (id.indexOf('v_' + r + '_') !== 0) continue;
        var v = EX_DB[r][2].find(function(z){ return varKey(r, z) === id; }); if (v) return { id: id, name: (exFicheOf(id) || {}).nom || v[1], img: v[4] || null }; }
      return null; };
    window.exInstrInfo = function(exId){ var f = typeof exFicheOf === 'function' ? exFicheOf(exId) : null; if (!f) return null;
      var x = getEx(exId), norm = function(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
      var nm = norm(x.name), seen = {}, syn = []; seen[nm] = 1;
      (f.syn || []).forEach(function(s){ var k = norm(s); if (k && !seen[k] && nm.indexOf(k) < 0 && syn.length < 4) { seen[k] = 1; syn.push(s); } });
      var used = {}; used[exId] = 1;
      var refs = function(ids){ return (ids || []).filter(function(id){ if (used[id]) return false; used[id] = 1; return true; }).map(exRefOf).filter(Boolean); };
      var vars = refs(f.vars).map(function(r){ r.short = r.name; return r; }), alts = refs(f.alts);
      return { desc: f.desc || '', tips: f.tips || [], errs: f.errs || [], syn: syn, vars: vars, alts: alts }; };
  }`;
