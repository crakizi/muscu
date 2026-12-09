// Fiche exercice › Instructions, maquette B validée par Vuthy le 09/12 : « Aussi appelé », variantes (nom court) et alternatives
// d'un exercice, d'après sa fiche du catalogue. Copie de exRefOf / exShortName / exInstrInfo de dev/src/program.js, injectée par le
// pont seulement si l'app web publiée ne les a pas encore (même règle que les autres copies de bridge.ts). Testé : instr-inject.test.ts
export const INSTR_JS = String.raw`  if (typeof exInstrInfo !== 'function') {
    window.exRefOf = function(id){ if (EX[id] || customEx()[id]) { var x = getEx(id); if (x.deleted) return null;
        return { id: id, name: x.name, img: exImgOf(id), sub: x.parent && EX_DB[x.parent] ? 'variante de ' + getEx(x.parent).name : '' }; }
      if (!/^v_/.test(id)) return null; var ks = Object.keys(EX_DB);
      for (var k = 0; k < ks.length; k++) { var r = ks[k]; if (id.indexOf('v_' + r + '_') !== 0) continue;
        var v = EX_DB[r][2].find(function(z){ return varKey(r, z) === id; }); if (v) return { id: id, name: v[1], img: v[4] || null, sub: 'variante de ' + getEx(r).name }; }
      return null; };
    window.exShortName = function(fam, name){ var n = String(name || ''), base = String(fam || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (!base || n.toLowerCase().indexOf(base.toLowerCase()) !== 0 || !/^[\s(–-]/.test(n.slice(base.length))) return n;
      var rest = n.slice(base.length).trim().replace(/^[–-]\s*/, ''), par = rest.match(/^\(([^)]+)\)$/); if (par) rest = par[1];
      return rest && rest.length <= 28 ? rest.charAt(0).toUpperCase() + rest.slice(1) : n; };
    window.exInstrInfo = function(exId){ var f = typeof exFicheOf === 'function' ? exFicheOf(exId) : null; if (!f) return null;
      var x = getEx(exId), norm = function(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
      var nm = norm(x.name), seen = {}, syn = []; seen[nm] = 1;
      (f.syn || []).forEach(function(s){ var k = norm(s); if (k && !seen[k] && nm.indexOf(k) < 0 && syn.length < 4) { seen[k] = 1; syn.push(s); } });
      var C = typeof EX_CAT !== 'undefined' ? EX_CAT : {}, fam = function(id){ return (EX[id] && EX[id].fam) || (C[id] && C[id][0]) || ''; };
      var used = {}; used[exId] = 1;
      var refs = function(ids){ return (ids || []).filter(function(id){ if (used[id]) return false; used[id] = 1; return true; }).map(exRefOf).filter(Boolean); };
      var vars = refs(f.vars).map(function(r){ r.short = /^v_/.test(r.id) && !EX[r.id] ? r.name : exShortName(fam(exId) || fam(r.id), r.name); return r; });
      // alternatives : le nom de leur fiche du catalogue, jamais l'ancien nom de variante ni « variante de … »
      var alts = refs(f.alts).map(function(r){ r.name = (exFicheOf(r.id) || {}).nom || r.name; r.sub = ''; return r; });
      return { desc: f.desc || '', tips: f.tips || [], errs: f.errs || [], syn: syn, vars: vars, alts: alts }; };
  }`;
