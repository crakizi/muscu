// ===================== BLOC 2 · LIVRAISON D (01/12) : Profil › Réglages muscu (maquette reglages-experts, écran 3) =====================
// Valable pour toute l'app ; rangés dans le profil (document « profile » du Store, nouveaux champs seulement) :
// plateMin (plus petit disque, kg par côté : nouveau), wuStats (échauffement dans les stats : nouveau), keepAwake (écran allumé en séance),
// restAlert ("son" | "vibr" : la cloche de la pilule de repos, même réglage), autoClose (heures avant de fermer une séance oubliée, 0 = jamais),
// recSnd / recVib (06/12, séance inspiré d'une autre appli de l'app iPhone : son et vibration d'un nouveau record ; allumés par défaut, false = coupé).
// 19/12 (Q62) : fin du repos, son et vibration du record sont passés dans Profil › Sons et vibrations (sons.js) ; ici, « Sons de la séance › ».
const PLATES_ALL = [25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5];
const plateMinOf = () => { const v = +profile().plateMin; return v > 0 ? v : 1.25; };
function platesList() { const m = plateMinOf(); return PLATES_ALL.filter(p => p >= m - 1e-9); }
// cran de la charge conseillée : à la barre, 2 × le plus petit disque (un de chaque côté) ; « Cran de charge » changé dans les réglages : celui-là ;
// sinon celui du matériel, comme − et + dans la séance (haltères 2 kg, machine 5 kg), sauf si la charge d'avant (top) montre des crans de 2,5 kg
function incOf(exId, top) {
  const p = profile(), inc = +p.increment || 2.5; if (typeof barOf === "function" && barOf(exId)) return +p.plateMin > 0 ? Math.round(2 * p.plateMin * 100) / 100 : inc; if (inc !== 2.5) return inc;
  const eq = svEqOf(exId), st = SVR.stepFor(eq, inc, +p.plateMin || null), on = k => Math.abs(top / k - Math.round(top / k)) < 1e-6;
  return top > 0 && ((eq === "machine" && !on(5)) || (eq === "halteres" && !on(2) && on(2.5))) ? 2.5 : st;
}
// échauffement dans les stats (comme une autre appli) : volume et records comptent aussi les séries d'échauffement si c'est allumé
function statSets(e) { return profile().wuStats ? (e.sets || []).filter(s => s && (s.w > 0 || s.r > 0 || s.sec > 0 || s.km > 0)) : workSets(e); }
function setProfileKeys(o) { Store.set("profile", Object.assign(clone(Store.get("profile", {}) || {}), o)); }
// (28/12, lot 3 : l'écran « Réglages muscu » est devenu Réglages › Séance, reglages.js ; mêmes champs du profil)
