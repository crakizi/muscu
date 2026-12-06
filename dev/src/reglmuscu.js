// ===================== BLOC 2 · LIVRAISON D (01/12) : Profil › Réglages muscu (maquette reglages-experts, écran 3) =====================
// Valable pour toute l'app ; rangés dans le profil (document « profile » du Store, nouveaux champs seulement) :
// plateMin (plus petit disque, kg par côté : nouveau), wuStats (échauffement dans les stats : nouveau), keepAwake (écran allumé en séance),
// restAlert ("son" | "vibr" : la cloche de la pilule de repos, même réglage), autoClose (heures avant de fermer une séance oubliée, 0 = jamais),
// recSnd / recVib (06/12, séance style Hevy de l'app iPhone : son et vibration d'un nouveau record ; allumés par défaut, false = coupé).
const PLATES_ALL = [25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5];
const plateMinOf = () => { const v = +profile().plateMin; return v > 0 ? v : 1.25; };
function platesList() { const m = plateMinOf(); return PLATES_ALL.filter(p => p >= m - 1e-9); }
// cran de la charge conseillée : à la barre, 2 × le plus petit disque (un de chaque côté) ; ailleurs, le cran du profil
function incOf(exId) { const p = profile(); if (+p.plateMin > 0 && typeof barOf === "function" && barOf(exId)) return Math.round(2 * p.plateMin * 100) / 100; return p.increment || 2.5; }
// échauffement dans les stats (comme Hevy) : volume et records comptent aussi les séries d'échauffement si c'est allumé
function statSets(e) { return profile().wuStats ? (e.sets || []).filter(s => s && (s.w > 0 || s.r > 0 || s.sec > 0 || s.km > 0)) : workSets(e); }
function setProfileKeys(o) { Store.set("profile", Object.assign(clone(Store.get("profile", {}) || {}), o)); }
function viewRegMuscu() {
  const p = profile(), tg = (k, on) => `<button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" data-act="rmTog" data-k="${k}"><i></i></button>`;
  const ac = p.autoClose == null ? 5 : +p.autoClose;
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="profile" aria-label="Retour au profil">‹</button><h1 style="margin:0">Réglages muscu</h1></div>
    <div class="plist" style="margin-top:12px">
      <div class="prow-in"><div class="grow"><div class="b sm">Plus petit disque</div><div class="xs mut">pour arrondir la charge conseillée à la barre et le calcul des disques</div></div>
        <select data-input="rmPlate" aria-label="Plus petit disque" style="width:auto">${[0.5, 1, 1.25, 2.5].map(v => `<option value="${v}" ${v === plateMinOf() ? "selected" : ""}>${fmtKg(v)} kg</option>`).join("")}</select></div>
      <div class="prow-in"><div class="grow"><div class="b sm">Unités</div><div class="xs mut">les livres viendront plus tard</div></div><span class="sm b">kg</span></div>
      <div class="prow-in"><div class="grow"><div class="b sm">Échauffement dans les stats</div><div class="xs mut">compter ou non volume et records</div></div>${tg("wuStats", !!p.wuStats)}</div>
      <div class="prow-in"><div class="grow"><div class="b sm">Écran allumé en séance</div></div>${tg("keepAwake", p.keepAwake !== false)}</div>
      <div class="prow-in"><div class="grow"><div class="b sm">Fin du repos</div><div class="xs mut">dans l'app iPhone : même réglage que la cloche de la pilule de repos</div></div>
        <div class="segtabs psegs"><button class="${p.restAlert !== "vibr" ? "on" : ""}" data-act="rmAlert" data-v="son">Son + vibr.</button><button class="${p.restAlert === "vibr" ? "on" : ""}" data-act="rmAlert" data-v="vibr">Vibr. seule</button></div></div>
      <div class="prow-in"><div class="grow"><div class="b sm">Son du record</div><div class="xs mut">🏆 nouveau record pendant la séance (app iPhone)</div></div>${tg("recSnd", p.recSnd !== false)}</div>
      <div class="prow-in"><div class="grow"><div class="b sm">Vibration</div><div class="xs mut">au nouveau record</div></div>${tg("recVib", p.recVib !== false)}</div>
      <div class="prow-in"><div class="grow"><div class="b sm">Fermeture auto</div><div class="xs mut">séance oubliée : fermée après ce temps sans série (« Annuler » au retour)</div></div>
        <select data-input="rmAuto" aria-label="Fermeture automatique" style="width:auto">${[[0, "Jamais"], [3, "3 h"], [5, "5 h"], [8, "8 h"]].map(([v, l]) => `<option value="${v}" ${v === ac ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    </div><p class="xs mut" style="margin:6px 4px">Valable pour toute l'app.</p>`;
}
Object.assign(ACT, {
  rmTog: el => { const k = el.dataset.k, p = profile(), onByDefault = k === "keepAwake" || k === "recSnd" || k === "recVib"; // allumés tant qu'on ne les a pas coupés
    setProfileKeys({ [k]: onByDefault ? p[k] === false : !p[k] }); if (k === "keepAwake" && typeof wakeSync === "function") wakeSync(); render(); },
  rmAlert: el => { setProfileKeys({ restAlert: el.dataset.v }); render(); }
});
document.addEventListener("change", ev => { const el = ev.target, k = el && el.dataset && el.dataset.input;
  if (k === "rmPlate") { setProfileKeys({ plateMin: +el.value }); render(); } else if (k === "rmAuto") { setProfileKeys({ autoClose: +el.value }); render(); } });
// Profil › Séance : l'entrée « Réglages muscu › »
(function () { const vp0 = viewProfile; viewProfile = function () { return vp0.apply(this, arguments).replace('<div class="card"><h2>Séance</h2>', '<div class="card"><h2>Séance</h2><button class="sec" style="width:100%;margin-bottom:10px" data-act="tab" data-v="rmuscu">⚙︎ Réglages muscu ›</button>'); }; })();
