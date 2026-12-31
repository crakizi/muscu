// ===================== COMMUNAUTÉ, AVANT L'OUVERTURE D'AMIS (31/12/2026, demande de Vuthy : l'onglet se voit toujours) =====================
// Mis dans la page quand la partie Amis n'y est pas (build.py). Pendant l'essai d'Amis (AMIS_ESSAI, 31/12), il est aussi dans la page, avec
// communaute.js : il se montre tant que le serveur n'a pas répondu « ouvert » pour ce compte (amisessai.js), puis communaute.js prend la place.
// Les quatre petits onglets Amis · Classement · Défis · Groupes, Kettle, et une phrase par onglet pour dire à quoi ça sert.
// Aucun appel au serveur, aucune donnée écrite, aucun bouton qui ne marche pas : on passe seulement d'un onglet à l'autre.
// « Je m'en sers pour » : nutrition seule ne parle pas de séances, sport seul ne parle pas de recettes.
const CB_TABS = [["amis", "Amis"], ["classement", "Classement"], ["defis", "Défis"], ["groupes", "Groupes"]];
const CB_IC = { // mêmes dessins que communaute.js
  amis: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><circle cx="17" cy="9" r="2.6"/><path d="M16.2 14.4c2.6.2 4.3 2 4.8 4.8"/>',
  classement: '<path d="M4 20h16"/><path d="M9.5 20V9h5v11"/><path d="M4.5 20v-6h5"/><path d="M14.5 20v-8h5v8"/>',
  defis: '<path d="M5 4l6 8M19 4l-6 8"/><circle cx="12" cy="16" r="4.2"/><path d="M12 14.2v3.6M10.4 16h3.2"/>',
  groupes: '<circle cx="12" cy="7.5" r="2.8"/><circle cx="5.5" cy="11" r="2.3"/><circle cx="18.5" cy="11" r="2.3"/><path d="M7.5 20c.5-3 2.3-4.8 4.5-4.8s4 1.8 4.5 4.8"/><path d="M2 19c.3-2 1.5-3.4 3.3-3.6M22 19c-.3-2-1.5-3.4-3.3-3.6"/>'
};
const cbSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${CB_IC[k]}</svg>`;
// par onglet : le titre, la phrase, et la ligne courte de la liste (onglet Amis)
function cbTexts() {
  const M = typeof appMode === "function" ? appMode() : "both";
  return {
    amis: ["Bientôt, ajoute tes amis", M === "nutri" ? "Vos recettes, au même endroit." : M === "muscu" ? "Vos séances, au même endroit." : "Vos séances et vos recettes, au même endroit."],
    classement: ["Bientôt, le classement", M === "nutri" ? "Chaque semaine, tu verras les jours notés de tes amis à côté des tiens." : "Chaque semaine, tu verras les séances de tes amis à côté des tiennes.", "Ta semaine face à tes amis"],
    defis: ["Bientôt, les défis", "Vous choisirez un objectif à deux ou à plusieurs, et vous le suivrez ensemble.", "Un objectif à deux ou à plusieurs"],
    groupes: ["Bientôt, les groupes", M === "nutri" ? "Tu réuniras tes amis pour vous motiver et partager vos recettes." : "Tu réuniras tes amis pour vous motiver et partager vos séances.", M === "nutri" ? "Se motiver ensemble" : "S'entraîner ensemble"]
  };
}
function cbView() {
  const T = cbTexts(), t = T[S.cmT] ? S.cmT : "amis";
  const tabs = `<div class="cmtabs" role="tablist">${CB_TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === t}" class="cmtab${k === t ? " on" : ""}" id="cmt-${k}" data-act="cmTab" data-v="${k}">${cbSvg(k)}<span>${l}</span></button>`).join("")}</div>`;
  const list = t !== "amis" ? "" : `<div class="card cbl">${CB_TABS.slice(1).map(([k, l]) => `<button class="cbr" data-act="cmTab" data-v="${k}">${cbSvg(k)}<span><b>${l}</b><small>${T[k][2]}</small></span></button>`).join("")}</div>`;
  return pfHeadHTML("amis") + tabs + `<div class="cmpage" role="tabpanel" aria-labelledby="cmt-${t}"><div class="card cmhello">${pfKettle("big")}<h2 class="b cmht">${T[t][0]}</h2><p class="sm mut">${T[t][1]}</p></div>${list}</div>`;
}
// sans Amis dans la page : toujours ; pendant l'essai : tant que le serveur n'a pas dit « ouvert » pour ce compte
function cbShow() { return typeof cmView !== "function" || (typeof FR_ACC !== "undefined" && FR_ACC.ok !== true); }
(function () { const v0 = viewAmis; viewAmis = function () { if (S.tab === "amis" && typeof frAccCheck === "function") frAccCheck(); return S.tab === "amis" && cbShow() ? cbView() : v0.apply(this, arguments); }; })();
if (!ACT.cmTab) ACT.cmTab = el => { S.cmT = el.dataset.v; render(); window.scrollTo(0, 0); const b = document.getElementById("cmt-" + S.cmT); if (b) b.focus({ preventScroll: true }); }; // le clavier et le lecteur d'écran restent sur l'onglet choisi
(function () {
  const st = document.createElement("style"); st.id = "cbcss";
  st.textContent = typeof cmView === "function" ? `.cbl{padding:2px 16px}.cbr{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:10px 0;background:none;border:0;border-radius:0;color:var(--txt);text-align:left}
.cbr svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}
.cbr+.cbr{border-top:1px solid var(--line)}.cbr b,.cbr small{display:block}.cbr b{font-size:16px}.cbr small{font-size:13px;font-weight:400;color:var(--mut);margin-top:2px}` : `
.cmtabs{display:flex;gap:4px;margin:4px 0 0;padding:0 4px;position:relative;z-index:1}
.cmtab{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 2px 7px;border-radius:14px 14px 0 0;background:transparent;color:var(--mut);font-size:12px;font-weight:600;min-height:56px;border:1px solid transparent;border-bottom:0}
.cmtab svg,.cbr svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}
.cmtab.on{background:var(--card);color:var(--txt);border-color:var(--line);margin-bottom:-1px;padding-bottom:8px}
.cmpage{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:12px}
.cmtabs:has(.cmtab.on:first-child)+.cmpage{border-top-left-radius:0}.cmtabs:has(.cmtab.on:last-child)+.cmpage{border-top-right-radius:0}
.cmpage .card{box-shadow:none;background:var(--bg);border-color:var(--line)}.cmpage .card:last-child{margin-bottom:0}
.cmhello{text-align:center;padding:18px 14px 22px}.cmhello .pfk{display:block;margin:0 auto 8px;height:150px;width:auto}.cmht{font-size:18px;margin:4px 0;color:var(--txt)}.cmhello .sm{margin:6px 0 0}
.cbl{padding:2px 16px}.cbr{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:10px 0;background:none;border:0;border-radius:0;color:var(--txt);text-align:left}
.cbr+.cbr{border-top:1px solid var(--line)}.cbr b,.cbr small{display:block}.cbr b{font-size:16px}.cbr small{font-size:13px;font-weight:400;color:var(--mut);margin-top:2px}
@media(max-width:340px){.cmtab{font-size:11px}.cmtabs{gap:0;padding:0}}
`; document.head.appendChild(st);
})();
