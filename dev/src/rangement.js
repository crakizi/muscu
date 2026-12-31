// ===================== LE NOUVEAU RANGEMENT, LOT A (31/12/2026, cahier privé « rangement, profil, progrès et communauté ») =====================
// Barre du bas : Accueil · Nutrition · Séance · Communauté · Explorer, Séance au milieu, Explorer tout à droite ; plus de Profil.
// Communauté seulement quand Amis est ouvert (amisOn) : avant, quatre onglets. Nutrition seule ou sport seul : l'onglet de l'autre
// partie n'est pas là (navTabsHTML, accueil.js). Les boutons gardent leur data-v (pastilles posées par d'autres domaines).
// En haut à droite de chaque onglet, toujours dans cet ordre et à la même place : la cloche (seulement si elle a quelque chose à
// montrer), la roue (page Réglages), la photo (le profil ; sans photo, Kettle). Dessin petit, zone à toucher de 44 points.
// Les titres à deux mots (Journal · Cuisine, Séance · Progrès) remplacent la rangée grise : le mot ouvert est gros avec un trait.
// Contrat avec le lot B (profilpage.js, Amis) : openProfil() et openProgres(section) ; le « ‹ » revient à l'onglet d'où l'on vient.
// Chargé en dernier (après pendant.js). Aucune donnée écrite : seulement l'affichage et la navigation.

// ---------- la barre du bas ----------
ICONS.amis = '<circle cx="9" cy="8" r="3.2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M15.5 5.2a3 3 0 1 1 0 5.8M17.5 14.8c2 .6 3.2 2.3 3.5 5.2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>';
function raTabs() {
  const L = [["home", "Accueil"], ["nutrition", "Nutrition"], ["workout", "Séance"]];
  if (typeof amisOn === "function" && amisOn()) L.push(["amis", "Communauté"]);
  L.push(["explore", "Explorer"]); return L;
}
function raSetTabs() {
  const L = raTabs(); NAV_TABS.splice(0, NAV_TABS.length, ...L);
  if (typeof SWIPE_TABS !== "undefined") SWIPE_TABS.splice(0, SWIPE_TABS.length, ...L.flatMap(([k]) => k === "nutrition" ? ["today", "fridge"] : [k]));
}
raSetTabs();
(function () { const r0 = render; render = function () { raSetTabs(); return r0.apply(this, arguments); }; })();
// onglet allumé : les pages qui vivaient sous Profil allument leur partie ; les réglages, l'onglet d'où l'on vient
const raLit = o => (o && NAV_OF[o] && NAV_OF[o] !== o ? NAV_OF[o] : o) || "";
Object.assign(NAV_OF, { histw: "workout", modif: "workout", recup: "workout", rmuscu: "workout", douleurs: "workout", masalle: "workout", progs: "workout",
  profilnut: "nutrition", coach: "home" });
// la page Amis : l'onglet Communauté s'il est dans la barre, sinon Explorer (d'où on l'ouvre)
["amis", "friends"].forEach(k => Object.defineProperty(NAV_OF, k, { enumerable: true, configurable: true, get: () => (typeof amisOn === "function" && amisOn() ? "amis" : "explore") }));
["reglages", "sons", "notifs", "rappel", "unites"].forEach(k => Object.defineProperty(NAV_OF, k, { enumerable: true, configurable: true, get: () => raLit(S.rgOrig) }));

// ---------- en haut à droite : cloche, roue, photo ----------
function topIconsHTML() {
  let bell = ""; try { if (typeof homeBellItems === "function" && homeBellItems().length) bell = homeBellHTML(); } catch (e) {}
  const gear = `<button class="tpi" data-act="rglOpen" aria-label="Réglages">${typeof rgIc === "function" ? rgIc("gear") : "⚙"}</button>`;
  const me = `<button class="tpi tpi-me" data-act="raProfil" aria-label="Mon profil">${typeof pfKettle === "function" ? pfKettle("tpk") : "👤"}</button>`;
  return `<div class="tpi-row">${bell}${gear}${me}</div>`;
}
// la ligne du titre : un grand mot, ou deux (le mot ouvert gros avec un trait, l'autre pâle), puis les icônes
function tabHeadHTML(title, words, cur) {
  const t = words
    ? `<div class="tth-w" role="tablist">${words.map(([k, l, a]) => `<button role="tab" aria-selected="${k === cur}" class="tth-b${k === cur ? " on" : ""}" ${a}>${l}</button>`).join("")}</div>`
    : `<h1 class="tth-h">${title}</h1>`;
  return `<div class="tth">${t}${topIconsHTML()}</div>`;
}
const RA_NUT = [["today", "Journal", 'data-act="tab" data-v="today"'], ["fridge", "Cuisine", 'data-act="tab" data-v="fridge"']];
const RA_SEA = [["workout", "Séance", 'data-act="tab" data-v="workout"'], ["progress", "Progrès", 'data-act="raProgres"']];
// Nutrition : « Journal · Cuisine » à la place de la rangée grise (nutSegHTML est appelé par les deux vues, accueil.js)
nutSegHTML = cur => tabHeadHTML("", RA_NUT, cur).replace('class="tth-w"', 'class="tth-w nseg"'); // .nseg : repère gardé pour les tests et le pont
// Séance (onglet de Muscu, seancetab.js) : « Séance · Progrès » à la place du titre ; Progrès ouvre « Mes progrès » (lot B)
(function () { const vw = viewWorkout; viewWorkout = function () { const h = vw.apply(this, arguments);
  return typeof h === "string" ? h.replace(/<h1 class="svh1">Séance<\/h1>|<h1>Séance<\/h1>/, () => tabHeadHTML("", RA_SEA, "workout")) : h; }; })();

Object.assign(ACT, {
  raProfil: () => { if (typeof openProfil === "function") openProfil(); else ACT.tab({ dataset: { v: "profile" } }); },
  raProgres: () => { if (typeof openProgres === "function") openProgres(); else ACT.tab({ dataset: { v: "progress" } }); }
});
// la roue : la page Réglages revient à l'onglet d'où on l'a ouverte (avant : toujours au Profil)
(function () {
  const o = ACT.rglOpen, b = ACT.rglBack; if (!o || !b) return;
  ACT.rglOpen = function () { if (S.tab !== "reglages") S.rgOrig = S.tab; return o.apply(this, arguments); };
  ACT.rglBack = function () { const root = !(S.rgB || []).length && (!(RG_PAGES[S.rgP] || {}).up || RG_PAGES[S.rgP].up === "profile"), from = S.rgOrig;
    const r = b.apply(this, arguments); if (root && from && from !== "reglages" && S.tab === "profile") { S.tab = from; render(); } return r; };
})();
// un mot trop long rapetisse, jamais coupé (allemand, portugais, 320 px, texte en plus gros)
function raFit() { document.querySelectorAll("#app .tth-w").forEach(w => { w.style.removeProperty("--tth-fs"); let f = 30;
  while (w.scrollWidth > w.clientWidth + 1 && f > 15) { f -= 1; w.style.setProperty("--tth-fs", f + "px"); } }); }
(function () { const r0 = render; render = function () { const x = r0.apply(this, arguments); try { raFit(); } catch (e) {} return x; }; })();
addEventListener("resize", () => { try { raFit(); } catch (e) {} });
