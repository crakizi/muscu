// Noms des exercices dans la langue de l'app (31/12) : les dictionnaires de l'app iPhone n'ont pas les noms (trop lourds), la page web les a.
// Tout ce que la page web envoie aux écrans natifs passe par JSON.stringify(objet, nomTr) : les noms d'exercices y sont traduits.
// Jamais traduits : un nom donné par la personne, un programme ou une séance, le formulaire « Modifier l'exercice » (il serait enregistré),
// et la liste de recherche, qui porte déjà les deux noms (name et tr).
export const nomsJs = `
  var nomSet = null, nomCle = '', nomLu = null;
  var nomListe = function(){ // tous nos noms affichés ; refait quand la liste des variantes ou la langue change
    var cu = typeof customEx === 'function' ? customEx() || {} : {}, cle = I18N.lang + Object.keys(I18N.loaded || {}).length + ':' + Object.keys(cu).length; if (nomSet && nomCle === cle) return nomSet;
    var s = new Set(); Object.keys(EX).forEach(function(k){ s.add(EX[k].name); });
    if (typeof EX_NOM === 'object') Object.keys(EX_NOM).forEach(function(k){ s.add(EX_NOM[k]); });
    Object.keys(cu).forEach(function(k){ if (cu[k] && /^c_/.test(k)) s.delete(cu[k].name); }); nomCle = cle; return (nomSet = s); };
  var nomTr1 = function(n){ try { return nomListe().has(n) ? i18nTr(n, I18N.chain, I18N.lang) || n : n; } catch(e) { return n; } };
  var nomTr = function(k, v){
    if (typeof v !== 'string' || (k !== 'name' && k !== 'short' && k !== 'ssNext' && k !== 'likeName') || typeof I18N !== 'object' || !I18N.chain || !I18N.chain.length) return v;
    var p = this || {}; if (k === 'name' && ('tr' in p || 'like' in p || ('start' in p && !Array.isArray(p.sets)) /* une séance ; un exercice en cours a aussi « start », avec ses séries */ || 'entries' in p || (!p.id && program()[v]))) return v;
    return nomTr1(v); };
  // les noms arrivent un peu après la page (et à chaque changement de langue) : les écrans natifs se redessinent alors
  var nomAttend = function(){ if (typeof I18N !== 'object' || !I18N.contentReady || I18N.contentReady === nomLu) return; var p = nomLu = I18N.contentReady;
    p.then(function(){ if (I18N.contentReady === p && I18N.chain.length) send({ type: 'ready' }); }).catch(function(){}); };
`;
