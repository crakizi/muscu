// ===================== LE NOUVEAU RANGEMENT, LOT A (31/12/2026, cahier privé « rangement, profil, progrès et communauté ») =====================
// Barre du bas : Accueil · Nutrition · Séance · Communauté · Explorer, Séance au milieu, Explorer tout à droite ; plus de Profil.
// Communauté est toujours là, même avant l'ouverture d'Amis (demande de Vuthy, 31/12). Nutrition seule ou sport seul : l'onglet de l'autre
// partie n'est pas là (navTabsHTML, accueil.js). Les boutons gardent leur data-v (pastilles posées par d'autres domaines).
// En haut à droite de chaque onglet, toujours dans cet ordre et à la même place : la cloche (seulement si elle a quelque chose à
// montrer), la roue (page Réglages), la photo (le profil ; sans photo, Kettle). Dessin petit, zone à toucher de 44 points.
// Les titres à deux mots (Journal · Cuisine, Séance · Progrès) remplacent la rangée grise : le mot ouvert est gros avec un trait.
// Contrat avec le lot B (profilpage.js, Amis) : openProfil() et openProgres(section) ; le « ‹ » revient à l'onglet d'où l'on vient.
// Chargé en dernier (après pendant.js). Aucune donnée écrite : seulement l'affichage et la navigation.

// ---------- la barre du bas ----------
ICONS.amis = '<circle cx="9" cy="8" r="3.2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M15.5 5.2a3 3 0 1 1 0 5.8M17.5 14.8c2 .6 3.2 2.3 3.5 5.2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>';
function raTabs() {
  return [["home", "Accueil"], ["nutrition", "Nutrition"], ["workout", "Séance"], ["amis", "Communauté"], ["explore", "Explorer"]];
}
function raSetTabs() {
  const L = raTabs(); NAV_TABS.splice(0, NAV_TABS.length, ...L);
  const M = typeof appMode === "function" ? appMode() : "both", off = M === "nutri" ? "workout" : M === "muscu" ? "nutrition" : "";
  if (typeof SWIPE_TABS !== "undefined") SWIPE_TABS.splice(0, SWIPE_TABS.length, ...L.filter(([k]) => k !== off).flatMap(([k]) => k === "nutrition" ? ["today", "fridge"] : [k]));
}
raSetTabs();
(function () { const r0 = render; render = function () { raSetTabs(); return r0.apply(this, arguments); }; })();
// onglet allumé : les pages qui vivaient sous Profil allument leur partie ; les réglages, l'onglet d'où l'on vient
const raLit = o => (o && NAV_OF[o] && NAV_OF[o] !== o ? NAV_OF[o] : o) || "";
Object.assign(NAV_OF, { rmuscu: "workout", progs: "workout", coach: "home" });
// une page ouverte depuis le profil ou Mes progrès (une séance, Mes douleurs, Ma salle…) allume l'onglet d'où vient le profil ; sinon Séance
const RA_SUB = ["histw", "modif", "recup", "douleurs", "masalle"];
RA_SUB.forEach(k => Object.defineProperty(NAV_OF, k, { enumerable: true, configurable: true, set() {}, get: () => S.raSub || "workout" }));
(function () { const r0 = render; render = function () { const p = S.raPrevT, c = S.tab;
  if (RA_SUB.includes(c)) { if (p === "profile" || p === "progress") S.raSub = NAV_OF[p]; else if (!RA_SUB.includes(p)) S.raSub = null; } else if (c !== "profile" && c !== "progress") S.raSub = null;
  S.raPrevT = c; return r0.apply(this, arguments); }; })();
// la page Amis allume l'onglet Communauté
["amis", "friends"].forEach(k => Object.defineProperty(NAV_OF, k, { enumerable: true, configurable: true, set() {}, get: () => "amis" }));
Object.defineProperty(NAV_OF, "profilnut", { enumerable: true, configurable: true, set() {},
  get: () => (S.pnFrom === "today" || S.pnFrom === "fridge" ? NAV_OF[S.pnFrom] : NAV_OF.profile) }); // ce qu'allume la page d'où l'on vient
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
    ? `<h1 class="tth-sr">${(words.find(w => w[0] === cur) || words[0])[1]}</h1><div class="tth-w" role="tablist">${words.map(([k, l, a]) => `<button role="tab" aria-selected="${k === cur}" class="tth-b${k === cur ? " on" : ""}" ${a}>${l}</button>`).join("")}</div>`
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

if (typeof ppProgHeadHTML === "function") ppProgHeadHTML = (function (o) { return function () { const h = o.apply(this, arguments);
  if (S.pgOrig !== "workout") return h;
  return h.replace(/<div class="pphd ppback">[\s\S]*?<\/div>/, () => tabHeadHTML("", RA_SEA, "progress")); }; })(ppProgHeadHTML);
// la page Amis : « Communauté » et les icônes du haut, sans l'ancien en-tête « Profil · Moi · Progrès · Communauté »
if (typeof viewAmis === "function") viewAmis = (function (o) { return function () { const h = o.apply(this, arguments);
  if (S.tab !== "amis" || typeof pfHeadHTML !== "function") return h;
  const old = pfHeadHTML("amis"); return h.includes(old) ? h.replace(old, tabHeadHTML("Communauté")) : h; }; })(viewAmis);
Object.assign(ACT, {
  raProfil: () => { if (typeof openProfil === "function") openProfil(); else ACT.tab({ dataset: { v: "profile" } }); },
  raProgres: () => { if (typeof openProgres === "function") openProgres(); else ACT.tab({ dataset: { v: "progress" } }); }
});
// la roue : la page Réglages revient à l'onglet d'où on l'a ouverte (avant : toujours au Profil)
(function () {
  const o = ACT.rglOpen, b = ACT.rglBack, to = ACT.rgTo; if (!o || !b) return;
  if (to) ACT.rgTo = function () { if (S.tab !== "reglages") S.rgOrig = S.tab; return to.apply(this, arguments); };
  ACT.rglOpen = function () { if (S.tab !== "reglages") S.rgOrig = S.tab; return o.apply(this, arguments); };
  ACT.rglBack = function () { const root = !(S.rgB || []).length && (!(RG_PAGES[S.rgP] || {}).up || RG_PAGES[S.rgP].up === "profile"), from = S.rgOrig;
    const r = b.apply(this, arguments); if (root && from && from !== "reglages" && S.tab === "profile") { S.tab = from; render(); } return r; };
})();
// un mot trop long rapetisse, jamais coupé (allemand, portugais, 320 px, texte en plus gros)
function raFit() { document.querySelectorAll("#app .tth-w").forEach(w => { w.style.removeProperty("--tth-fs"); w.style.removeProperty("gap"); let f = 30;
  while (w.scrollWidth > w.clientWidth + 1 && f > 12) { f -= 1; w.style.setProperty("--tth-fs", f + "px"); w.style.gap = Math.max(8, Math.round(f * .47)) + "px"; } }); // 12 px : italien à 320 px avec la cloche
  // la barre du bas a toujours cinq onglets : à 320 px, tous les noms rapetissent ensemble si l'un ne tient pas
  const n = document.getElementById("nav"), B = n ? [...n.querySelectorAll("button")] : []; if (!B.length) return;
  B.forEach(b => b.style.removeProperty("font-size")); let f = parseFloat(getComputedStyle(B[0]).fontSize);
  while (B.some(b => b.scrollWidth > b.clientWidth) && f > 8) { f -= .5; B.forEach(b => b.style.setProperty("font-size", f + "px")); } }
(function () { const r0 = render; render = function () { const x = r0.apply(this, arguments); try { raFit(); } catch (e) {}
  requestAnimationFrame(() => { try { raFit(); } catch (e) {} }); return x; }; })();
addEventListener("resize", () => { try { raFit(); } catch (e) {} });

// ---------- le geste retour (glisser vers la droite) dans les pages sans onglet : profil, Mes progrès, Réglages ----------
// (elles ne sont plus dans SWIPE_TABS : glisser ne doit pas changer d'onglet, mais faire comme « ‹ »)
function raBack() {
  const t = S.tab;
  if (t === "profile") { if (S.pfSub) return (S.pfSub === "rangs" && ACT.rgBack ? ACT.rgBack : ACT.pfBack)(); return ACT.ppBackProfil && ACT.ppBackProfil(); }
  if (t === "progress") { if (S.progSub) { S.progSub = null; render(); window.scrollTo(0, 0); return; } return ACT.ppBackProg && ACT.ppBackProg(); }
  if (t === "reglages") return ACT.rglBack();
}
const RA_BACK = ["profile", "progress", "reglages"];
// une rangée qui défile de côté, un champ, un dessin 3D : le doigt leur appartient (comme swipeBlocked, extras.js, sans sa liste d'onglets)
function raBlocked(t) { for (let el = t; el && el !== document.body; el = el.parentElement) {
  if (el.id === "scene3d" || el.tagName === "CANVAS" || el.id === "nav" || /INPUT|TEXTAREA|SELECT/.test(el.tagName)) return true;
  const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 4) return true; } return false; }
const RB = { on: false };
document.addEventListener("touchstart", e => { const p = e.touches[0];
  RB.on = e.touches.length === 1 && !S.sheet && RA_BACK.includes(S.tab) && !(p.clientX > 28 && raBlocked(e.target));
  if (RB.on) { RB.x = p.clientX; RB.y = p.clientY; RB.t = performance.now(); RB.dx = 0; RB.drag = false; } }, { passive: true });
document.addEventListener("touchmove", e => { if (!RB.on) return; const dx = e.touches[0].clientX - RB.x, dy = e.touches[0].clientY - RB.y;
  if (!RB.drag) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { RB.on = false; return; } if (dx > 14 && dx > 1.3 * Math.abs(dy)) RB.drag = true; else return; }
  e.preventDefault(); // sinon le navigateur fait « page précédente » et quitte l'app
  RB.dx = Math.max(0, dx); const a = $("#app"); a.style.transition = "none"; a.style.transform = `translateX(${RB.dx}px)`; }, { passive: false });
document.addEventListener("touchend", () => { if (!RB.on) return; RB.on = false; if (!RB.drag) return; const a = $("#app");
  const v = RB.dx / Math.max(1, performance.now() - RB.t); a.style.transition = "transform .2s ease-out"; a.style.transform = "";
  if (RB.dx > innerWidth * 0.22 || (v > 0.5 && RB.dx > 40)) raBack(); });

// ---------- un ‹ vers un onglet qui n'est plus dans la barre (mode changé entre-temps) : l'Accueil ----------
const raGone = () => { const M = typeof appMode === "function" ? appMode() : "both"; return M === "nutri" ? ["workout"] : M === "muscu" ? ["today", "fridge"] : []; };
["ppBackProfil", "ppBackProg", "rglBack"].forEach(k => { const o = ACT[k]; if (typeof o !== "function") return;
  ACT[k] = function () { const from = S.tab, r = o.apply(this, arguments); if (S.tab !== from && raGone().includes(S.tab)) { S.tab = "home"; render(); } return r; }; });
