// ===================== ESSAI D'AMIS AVEC UNE LISTE DE COMPTES (oui du propriétaire du projet, 31/12/2026) =====================
// Seulement dans la page faite avec AMIS_ESSAI=1 (build.py). Le code d'Amis est là, mais rien d'Amis ne marche tant que le serveur n'a pas
// répondu « ouvert » pour le compte connecté (liste d'accès fr_priv.acces, migrations/2026-12-31-amis-acces.sql). D'ici là :
// · frAvail() dit non : aucun autre appel à Amis (file, fil, notifications, photos), rien d'Amis à l'accueil ni dans Progrès ;
// · l'onglet Communauté montre la page « Bientôt, ajoute tes amis » (communautebientot.js).
// Sans compte, hors ligne, ou si la question échoue : « Bientôt ». Une seule question au serveur, « fr_acces_state », au démarrage,
// en ouvrant Communauté, au retour d'internet ; pas plus d'une fois toutes les 10 minutes quand la réponse est « fermé ».
// Retiré de la liste après coup : la première porte qui répond « amis_ferme » referme Amis tout de suite.
const FR_ACC = { ok: null, at: 0, busy: false };
const frAvail0 = frAvail;
frAvail = function () { return FR_ACC.ok === true && frAvail0(); };
async function frAccCheck(force) {
  if (FR_ACC.busy || FR_ACC.ok === true || !frAvail0() || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  if (!force && FR_ACC.at && Date.now() - FR_ACC.at < 600000) return;
  FR_ACC.busy = true; FR_ACC.at = Date.now();
  try {
    const r = await frCall("fr_acces_state", {});
    if (r && r.ok === true) { FR_ACC.ok = true; if (typeof frSoon === "function") frSoon(50); if (typeof render === "function") render(); }
    else FR_ACC.ok = false;
  } catch (e) { /* hors ligne, serveur absent : on reste sur « Bientôt » et on réessaiera */ }
  finally { FR_ACC.busy = false; }
}
(function () {
  const call0 = frCall;
  frCall = async function (fn, body) {
    try { return await call0(fn, body); }
    catch (e) {
      if (/amis_ferme/.test(String(e && e.message)) && FR_ACC.ok === true) { FR_ACC.ok = false; FR_ACC.at = Date.now(); setTimeout(() => { if (typeof render === "function") render(); }, 0); }
      throw e;
    }
  };
  if (typeof PHONE !== "undefined" && PHONE.host) return; // grand écran : c'est l'app dans le cadre qui pose la question
  window.addEventListener("online", () => frAccCheck(true));
  setTimeout(() => frAccCheck(true), 800);
})();
