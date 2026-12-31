// ===================== ESSAI D'AMIS AVEC UNE LISTE DE COMPTES (oui du propriétaire du projet, 31/12/2026) =====================
// Seulement dans la page faite avec AMIS_ESSAI=1 (build.py). Le code d'Amis est là, mais rien d'Amis ne marche tant que le serveur n'a pas
// répondu « ouvert » pour le compte connecté (liste d'accès fr_priv.acces, migrations/2026-12-31-amis-acces.sql). D'ici là :
// · frAvail() dit non : aucun autre appel à Amis (file, fil, notifications, photos), rien d'Amis à l'accueil ni dans Progrès ;
// · l'onglet Communauté montre la page « Bientôt, ajoute tes amis » (communautebientot.js).
// Sans compte, hors ligne, ou si la question échoue : « Bientôt ». Une seule question au serveur, « fr_acces_state », au démarrage,
// en ouvrant Communauté, au retour d'internet ; pas plus d'une fois toutes les 10 minutes quand la réponse est « fermé ».
// Retiré de la liste après coup : la première porte qui répond « amis_ferme » referme Amis tout de suite (et la feuille ouverte).
// Pas de réponse (réseau, serveur en panne) : la question est reposée 45 secondes plus tard.
// Un lien d'ami, de groupe ou de séance (ou un QR) ouvert pendant ce temps attend la réponse sans rien dire : « ouvert », il se fait ;
// « fermé » ou sans compte, il ne fait rien, comme la page en ligne normale (frGate).
const FR_ACC = { ok: null, at: 0, busy: false, wait: [] };
const frAvail0 = frAvail;
frAvail = function () { return FR_ACC.ok === true && frAvail0(); };
async function frAccCheck(force) {
  if (FR_ACC.busy || FR_ACC.ok === true || !frAvail0() || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  if (!force && FR_ACC.at && Date.now() - FR_ACC.at < 600000) return;
  FR_ACC.busy = true; FR_ACC.at = Date.now();
  try {
    const r = await frCall("fr_acces_state", {});
    if (r && r.ok === true) { FR_ACC.ok = true; if (typeof frSoon === "function") frSoon(50); if (typeof render === "function") render(); frAccRun(); }
    else { FR_ACC.ok = false; FR_ACC.wait = []; }
  } catch (e) { // hors ligne, serveur absent : on reste sur « Bientôt » et on redemande bientôt (les liens attendent)
    FR_ACC.at = Date.now() - 600000 + 45000; clearTimeout(FR_ACC.t); FR_ACC.t = setTimeout(() => frAccCheck(), 45500);
  }
  finally { FR_ACC.busy = false; }
}
function frAccRun() { const L = FR_ACC.wait.splice(0); for (const f of L) { try { f(); } catch (e) {} } }
frGate = function (fn) {
  if (FR_ACC.ok === true) return fn();
  if (!frAvail0()) return; // sans compte : rien, comme la page en ligne normale
  if (FR_ACC.ok === false && !FR_ACC.busy) return; // hors liste : rien
  FR_ACC.wait = FR_ACC.wait.slice(-4).concat(fn); frAccCheck(true); // la réponse n'est pas encore là : on attend, sans rien dire
};
(function () {
  const call0 = frCall;
  frCall = async function (fn, body) {
    try { return await call0(fn, body); }
    catch (e) {
      if (/amis_ferme/.test(String(e && e.message)) && FR_ACC.ok === true) { FR_ACC.ok = false; FR_ACC.at = Date.now(); FR_ACC.wait = [];
        setTimeout(() => { if (S.sheet && typeof closeSheet === "function") closeSheet(); if (typeof render === "function") render(); }, 0); }
      throw e;
    }
  };
  if (typeof PHONE !== "undefined" && PHONE.host) return; // grand écran : c'est l'app dans le cadre qui pose la question
  window.addEventListener("online", () => frAccCheck(true));
  setTimeout(() => frAccCheck(true), 800);
})();
