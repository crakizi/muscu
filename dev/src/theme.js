// ===================== DESIGN SYSTEM 2 (section Design) =====================
// ACTIF par défaut (choix de Vuthy du 26-27/11 : Black Cherry, style C, neutre + accents, accueil).
// « ?ds=0 » dans l'adresse = ancien design (comparaison). Les autres paramètres (?ds=1&m=…&s=…&c=…&mode=…&screen=…)
// et postMessage servent seulement à la page dev/apercu-design.html. Rien n'est écrit dans le stockage
// ni dans les réglages ; aucune donnée ni aucun calcul n'est touché.
const DS = { ctrl: false, on: true, o: { muscu: "cherry", style: "c", commun: "contextuel", mode: "" } };

// Couleur d'un jeton, résolue en « rgb(...) » (Chart.js, canvas) ou en nombre 0xRRGGBB (Three.js).
// Fonctionne aussi pour les jetons calculés (color-mix). el = élément dont on prend le contexte (carte foncée…).
function dsColor(name, fallback, el) {
  if (!DS.on) return fallback;
  const p = document.createElement("i"); p.style.cssText = `display:none;color:var(${name})`; (el || document.body).appendChild(p);
  const c = getComputedStyle(p).color; p.remove();
  const m = c.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
  return m ? `rgb(${Math.round(m[1] * 255)}, ${Math.round(m[2] * 255)}, ${Math.round(m[3] * 255)})` : (c || fallback);
}
function dsHex(name, fallback) {
  if (!DS.on) return fallback;
  const m = (dsColor(name, "") || "").match(/(\d+),\s*(\d+),\s*(\d+)/);
  return m ? (+m[1] << 16) | (+m[2] << 8) | +m[3] : fallback;
}
const DS_UNIV = { today: "nutrition", fridge: "cuisine", workout: "muscu", progress: "progression", coach: "commun", profile: "commun", home: "commun", explore: "commun", amis: "commun", progs: "muscu", masalle: "muscu", recup: "muscu", histw: "muscu", modif: "muscu", budget: "cuisine", diete: "cuisine", recettes: "cuisine", recette: "cuisine" };

function dsSet(o) {
  Object.assign(DS.o, o || {});
  if ("on" in (o || {})) DS.on = !!o.on;
  const h = document.documentElement, x = DS.o;
  if (DS.on) { h.dataset.ds = "2"; h.dataset.dsMuscu = x.muscu; h.dataset.dsStyle = x.style; h.dataset.dsCommun = x.commun; }
  else ["ds", "dsMuscu", "dsStyle", "dsCommun", "u"].forEach(k => delete h.dataset[k]);
  if (x.mode) h.classList.toggle("dark", x.mode === "dark"); // aperçu seulement : pas de localStorage
}

// Après chaque rendu : univers de l'écran, carte principale, graphiques
function dsAfter() {
  const h = document.documentElement, nav = document.getElementById("nav");
  if (DS.ctrl) [...document.querySelectorAll("#app .banner")].forEach(b => { if (/Mode aperçu/.test(b.textContent)) b.remove(); });
  if (!DS.on) { if (nav) delete nav.dataset.u; return; }
  h.dataset.u = DS_UNIV[S.tab] || "commun"; if (nav) nav.dataset.u = "commun";
  document.querySelectorAll(".ds-hero").forEach(e => e.classList.remove("ds-hero"));
  const app = document.getElementById("app"); let hero = null;
  if (S.tab === "home" || S.tab === "explore" || S.tab === "amis" || S.tab === "progs") hero = null; // ces écrans ont leurs propres cartes profondes
  else if (S.tab === "recup") hero = null; // sa carte foncée est .imphero (le nombre de séances) ; les autres cartes sont des notes claires (recupvue.js)
  else if (S.tab === "histw" || S.tab === "modif" || S.tab === "fin" || S.tab === "partage") hero = null; // la carte foncée est .mfnums (modifseance.js), .finhero ou la carte à partager (finvue.js)
  else if (S.tab === "today") hero = app.querySelector(".ring")?.closest(".card");
  // Progrès (choix de Vuthy du 04/12, après la publication du bloc 3 où la carte foncée avait disparu) : « Records récents » sur
  // Exercices ; la carte du graphique sur Corps et Mes exercices (comme avant) ; la 1re carte sur les autres sous-écrans
  // (« Cette semaine », « Records ») ; rien sur Séances. Règle : la couleur du design ne disparaît jamais d'un écran.
  else if (S.tab === "progress") hero = app.querySelector(".pgrec") || app.querySelector("canvas")?.closest(".card") || (app.querySelector(".pghd") ? app.querySelector(".card") : null);
  else if (S.tab === "workout") hero = app.querySelector(".set,.exhead")?.closest(".card") || app.querySelector(".card");
  else hero = app.querySelector(".card");
  // sans animation (04/12) : sur Progrès, drawCharts a déjà lu les styles de la page avant ce point, la carte passait donc du
  // blanc au foncé en 0,2 s à chaque affichage (texte déjà blanc : illisible pendant ce temps) ; .ds-now coupe les transitions
  if (hero) { hero.classList.add("ds-now", "ds-hero"); void hero.offsetHeight; hero.classList.remove("ds-now"); }
  dsCharts();
}
// Couleurs des graphiques (lues par drawCharts dans ui.js) : jetons Progression, lisibles sur la carte foncée.
function dsChartColors(canvas) {
  const el = canvas && canvas.closest(".card");
  return { point: dsColor("--chart-2", "#94a3b8", el), trend: dsColor("--chart-1", "#2563eb", el), bars: dsColor("--chart-3", "#60a5fa", el),
    target: dsColor("--fn-warn-fill", "#f59e0b", el), rm: dsColor("--mus-accent", "#e5484d", el), grid: dsColor("--line", "", el), tick: dsColor("--mut", "", el) };
}
// Axes : après le rendu, la carte principale a pu devenir foncée → on relit ses couleurs.
function dsCharts() {
  if (!DS.on || typeof Chart === "undefined" || !Chart.instances) return;
  Object.values(Chart.instances).forEach(c => {
    const C = dsChartColors(c.canvas);
    c.options.scales && Object.values(c.options.scales).forEach(s => { s.grid = Object.assign(s.grid || {}, { color: C.grid }); s.ticks = Object.assign(s.ticks || {}, { color: C.tick }); });
    c.data.datasets.forEach(d => { if (d._ds) ["borderColor", "backgroundColor"].forEach(k => { if (d._ds[k]) d[k] = C[d._ds[k]]; }); });
    c.update("none");
  });
}

// ---- Accueil : les 4 tuiles du 26/11 sont remplacées par l'Accueil « Aujourd'hui » du bloc 2 (01/12, accueil.js : homeHTML) ----

// ---- Barre d'onglets avec Accueil (validée le 27/11) : 5 onglets + Scanner au centre ; Coach et Profil passent en haut de l'accueil ----
ICONS.home = '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>';
// Bloc 2 (01/12) : Accueil · Nutrition · Séance · Progrès · Explorer, plus de Scanner au centre (accueil.js : navTabsHTML)
function dsNavHTML() { return navTabsHTML(); }

// ---- Branchements (seulement en mode aperçu) ----
(function dsInit() {
  const q = new URLSearchParams(location.search);
  DS.ctrl = q.has("ds") && q.get("ds") !== "0"; // page d'aperçu (contrôles, données de démo)
  const _render = render, _nav = navHTML;
  navHTML = function () { return DS.on ? dsNavHTML() : _nav.apply(this, arguments); };
  render = function () {
    if (DS.on && S.tab === "home") { if (isEditing() || S.dragging) { pendingRender = true; return; } document.getElementById("app").innerHTML = homeHTML(); document.getElementById("nav").innerHTML = navHTML(); renderSheet(); }
    else _render.apply(this, arguments);
    dsAfter();
  };
  dsSet({ on: q.get("ds") !== "0", muscu: q.get("m") || DS.o.muscu, style: q.get("s") || DS.o.style, commun: q.get("c") || DS.o.commun, mode: q.get("mode") || "" });
  if (DS.on && !q.get("screen")) S.tab = "home"; // l'app s'ouvre sur l'accueil
  if (!q.has("ds")) return;
  window.addEventListener("message", e => {
    if (e.origin !== location.origin || !e.data || !e.data.ds) return;
    const d = e.data.ds; dsSet(d);
    if (d.screen) dsScreen(d.screen); else render();
  });
  if (q.get("screen")) setTimeout(() => dsScreen(q.get("screen")), 0);
})();
function dsScreen(s) {
  S.sheet = null;
  if (s === "live" || s === "rest") {
    S.tab = "workout"; S.wMode = "list";
    if (!liveWorkout()) { const n = Object.keys(program())[0]; if (n && ACT.startW) ACT.startW({ dataset: { v: n } }); }
    render();
    if (s === "rest" && ACT.logSet && !document.getElementById("restBar")) { const b = document.querySelector("button[data-act=logSet]"); if (b) ACT.logSet(b); }
    return;
  }
  if (s === "sheet") { S.tab = "today"; render(); if (ACT.openAdd) ACT.openAdd({ dataset: {} }); dsAfter(); return; }
  S.tab = s; render(); window.scrollTo(0, 0);
}
